import type {
  Department,
  DepartmentRetentionStat,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  IndividualDevelopmentPlan,
  JobLevel,
  KpiMeasurementRecord,
  Locale,
  NineBoxAxisBand,
  NineBoxCategoryConfig,
  NineBoxCategoryKey,
  ObjectiveTask,
  Position,
  PromotionReadinessStatus,
  RetentionIntelligenceSummary,
  RetentionObservationRecord,
  SkillsGapAnalysis,
  SuccessionPlan,
  TalentAssessment,
  TalentDashboardMetrics,
  TalentMatrixConfig,
  TalentPotentialSignals,
  TenureBucket,
  TrainingCatalogCourse,
  TrainingEnrollment,
  WorkforceCapabilityMapSummary,
} from '@/src/types/domain';

export const MIN_RETENTION_AGGREGATION_THRESHOLD = 3;

export const DEFAULT_NINE_BOX_CATEGORIES: NineBoxCategoryConfig[] = [
  {
    key: 'high_perf_high_pot',
    performanceBand: 'high',
    potentialBand: 'high',
    label: 'High Performance / High Potential',
    labelAr: 'أداء مرتفع / إمكانات مرتفعة',
    description: 'Consistently exceeds approved role expectations and demonstrates strong readiness for broader leadership or complex strategic scope.',
    descriptionAr: 'يتجاوز باستمرار توقعات الدور المعتمدة ويُظهر جاهزية قوية لمسؤوليات قيادية أو استراتيجية أوسع.',
    developmentRecommendation: 'Prioritize executive mentoring, cross-functional strategic initiatives, and succession pipeline readiness for critical roles.',
    developmentRecommendationAr: 'أولوية للإرشاد القيادي والمبادرات الاستراتيجية متعددة الإدارات وتجهيز مسار التعاقب للوظائف الحرجة.',
    accentHex: '#168B74',
  },
  {
    key: 'high_perf_med_pot',
    performanceBand: 'high',
    potentialBand: 'medium',
    label: 'High Performance / Medium Potential',
    labelAr: 'أداء مرتفع / إمكانات متوسطة',
    description: 'Delivers strong, reliable results in current role with documented growth capacity in adjacent responsibilities.',
    descriptionAr: 'يحقق نتائج قوية وموثوقة في الدور الحالي مع قدرة موثقة للنمو في مسؤوليات مجاورة.',
    developmentRecommendation: 'Expand domain mastery, assign stretch projects, and validate leadership or cross-team readiness over 12–18 months.',
    developmentRecommendationAr: 'توسيع الإتقان التخصصي وإسناد مشاريع تطويرية والتحقق من الجاهزية القيادية خلال 12–18 شهراً.',
    accentHex: '#0D9488',
  },
  {
    key: 'high_perf_dev_pot',
    performanceBand: 'high',
    potentialBand: 'developing',
    label: 'High Performance / Developing Potential',
    labelAr: 'أداء مرتفع / إمكانات قيد التطوير',
    description: 'High-impact specialist or technical contributor excelling in current scope while building broader scope agility.',
    descriptionAr: 'متخصص عالي الأثر يتفوق في نطاقه الحالي مع العمل على تطوير مرونة التعامل مع نطاقات أوسع.',
    developmentRecommendation: 'Recognize deep domain expertise, encourage knowledge-sharing/mentoring, and target specific competency growth in IDP.',
    developmentRecommendationAr: 'تقدير الخبرة التخصصية العميقة وتشجيع نقل المعرفة واستهداف كفاءات محددة في خطة التطوير الفردية.',
    accentHex: '#102B46',
  },
  {
    key: 'med_perf_high_pot',
    performanceBand: 'medium',
    potentialBand: 'high',
    label: 'Medium Performance / High Potential',
    labelAr: 'أداء متوسط / إمكانات مرتفعة',
    description: 'Shows strong learning agility and leadership indicators while building consistent execution across current role KPIs.',
    descriptionAr: 'يُظهر سرعة تعلم ومؤشرات قيادية عالية مع الحاجة لترسيخ ثبات التنفيذ في مؤشرات الدور الحالي.',
    developmentRecommendation: 'Align manager coaching on current KPI execution barriers while maintaining structured leadership/stretch development.',
    developmentRecommendationAr: 'توجيه إشرافي لمعالجة عوائق مؤشرات الأداء الحالية مع استمرار التطوير القيادي المنظم.',
    accentHex: '#0284C7',
  },
  {
    key: 'med_perf_med_pot',
    performanceBand: 'medium',
    potentialBand: 'medium',
    label: 'Medium Performance / Medium Potential',
    labelAr: 'أداء متوسط / إمكانات متوسطة',
    description: 'Solid, steady core contributor meeting role expectations with balanced capacity for gradual growth.',
    descriptionAr: 'مساهم أساسي ثابت يفي بتوقعات الدور مع قابلية متوازنة للنمو التدريجي.',
    developmentRecommendation: 'Support targeted skill reinforcement through Role-based IDPs and quarterly check-ins.',
    developmentRecommendationAr: 'دعم تعزيز المهارات المستهدفة عبر خطط التطوير الفردية وجلسات المتابعة ربع السنوية.',
    accentHex: '#475569',
  },
  {
    key: 'med_perf_dev_pot',
    performanceBand: 'medium',
    potentialBand: 'developing',
    label: 'Medium Performance / Developing Potential',
    labelAr: 'أداء متوسط / إمكانات قيد التطوير',
    description: 'Meets core requirements in defined routines with opportunities to strengthen adaptability and skill breadth.',
    descriptionAr: 'يستوفي المتطلبات الأساسية ضمن المهام المحددة مع فرص لتعزيز التكيف واتساع المهارات.',
    developmentRecommendation: 'Focus on structured on-the-job training, clear milestone coaching, and closing documented position skill gaps.',
    developmentRecommendationAr: 'التركيز على التدريب العملي الموجه ووضوح الأهداف وإغلاق فجوات المهارات الموثقة للوظيفة.',
    accentHex: '#64748B',
  },
  {
    key: 'dev_perf_high_pot',
    performanceBand: 'developing',
    potentialBand: 'high',
    label: 'Developing Performance / High Potential',
    labelAr: 'أداء قيد التطوير / إمكانات مرتفعة',
    description: 'Demonstrates high adaptability or capability potential despite recent role-fit or onboarding gaps in performance.',
    descriptionAr: 'يُظهر قابلية تعلم وإمكانات عالية رغم وجود فجوات حديثة في الأداء أو ملاءمة الدور.',
    developmentRecommendation: 'Evaluate role-alignment and workload clarity, pair with intensive coaching, and review progress after 90 days.',
    developmentRecommendationAr: 'مراجعة ملاءمة الدور ووضوح المهام مع توجيه مكثف ومراجعة التقدم بعد 90 يوماً.',
    accentHex: '#D97706',
  },
  {
    key: 'dev_perf_med_pot',
    performanceBand: 'developing',
    potentialBand: 'medium',
    label: 'Developing Performance / Medium Potential',
    labelAr: 'أداء قيد التطوير / إمكانات متوسطة',
    description: 'Performance is currently below target expectations while moderate growth indicators are present.',
    descriptionAr: 'الأداء الحالي دون المستوى المستهدف مع وجود مؤشرات نمو متوسطة.',
    developmentRecommendation: 'Establish clear corrective milestones, structured training, and bi-weekly manager check-ins.',
    developmentRecommendationAr: 'تحديد معالم تصحيحية واضحة وتدريب موجه ومتابعة دورية منتظمة مع المدير.',
    accentHex: '#EA580C',
  },
  {
    key: 'dev_perf_dev_pot',
    performanceBand: 'developing',
    potentialBand: 'developing',
    label: 'Developing Performance / Developing Potential',
    labelAr: 'أداء قيد التطوير / إمكانات قيد التطوير',
    description: 'Requires focused foundational support to meet current role deliverables and build core competencies.',
    descriptionAr: 'يتطلب دعماً تأسيسياً مركزاً لتحقيق مخرجات الدور الحالي وبناء الكفاءات الأساسية.',
    developmentRecommendation: 'Prioritize structured performance support plan, essential competency courses, and documented manager coaching.',
    developmentRecommendationAr: 'إعطاء الأولوية لخطة دعم أداء منظمة ودورات كفاءات أساسية وتوجيه إشرافي موثق.',
    accentHex: '#B91C1C',
  },
];

export function createDefaultTalentMatrixConfig(
  companyId: string,
  updatedBy = 'system',
): TalentMatrixConfig {
  return {
    id: 'default',
    companyId,
    highMinScore: 85,
    mediumMinScore: 65,
    minPotentialSignalsRequired: 3,
    categories: DEFAULT_NINE_BOX_CATEGORIES,
    updatedBy,
    createdAt: '',
    updatedAt: '',
  };
}

function toIsoDate(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val.slice(0, 10);
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString().slice(0, 10);
  }
  return '';
}

function round1(n: number): number {
  return Number(n.toFixed(1));
}

function normalizeEvalTo100(ev: EmployeeEvaluation): number | null {
  if (typeof ev.calculatedScore !== 'number') return null;
  const min = ev.snapshot?.scaleMin ?? 0;
  const max = ev.snapshot?.scaleMax ?? 100;
  if (max <= min) return Math.max(0, Math.min(100, ev.calculatedScore));
  const pct = ((ev.calculatedScore - min) / (max - min)) * 100;
  return round1(Math.max(0, Math.min(100, pct)));
}

function scoreToBand(
  score: number | null,
  highMin: number,
  mediumMin: number,
): NineBoxAxisBand {
  if (score === null || Number.isNaN(score)) return 'insufficient_evidence';
  if (score >= highMin) return 'high';
  if (score >= mediumMin) return 'medium';
  return 'developing';
}

export function resolveBoxKey(
  perfBand: NineBoxAxisBand,
  potBand: NineBoxAxisBand,
): NineBoxCategoryKey | 'insufficient_evidence' {
  if (perfBand === 'insufficient_evidence' || potBand === 'insufficient_evidence') {
    return 'insufficient_evidence';
  }
  const pPrefix = perfBand === 'high' ? 'high_perf' : perfBand === 'medium' ? 'med_perf' : 'dev_perf';
  const tSuffix = potBand === 'high' ? 'high_pot' : potBand === 'medium' ? 'med_pot' : 'dev_pot';
  return `${pPrefix}_${tSuffix}` as NineBoxCategoryKey;
}

const JOB_LEVEL_COMPLEXITY: Record<JobLevel, number> = {
  entry: 52,
  specialist: 64,
  senior: 76,
  lead: 84,
  manager: 88,
  director: 94,
  executive: 98,
};

/**
 * Computes a Nine-Box talent assessment snapshot for one employee.
 * - Performance relies ONLY on historical approved evaluations (never drafts).
 * - Potential is calculated separately from documented development, learning agility,
 *   competency growth, responsibility complexity, leadership evidence, objective delivery,
 *   and additional responsibilities — NEVER duplicating the performance evaluation score
 *   and NEVER using protected characteristics.
 */
export function assessEmployeeNineBox(params: {
  companyId: string;
  employee: Employee;
  employees: Employee[];
  department?: Department;
  position?: Position;
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  skillsGaps: SkillsGapAnalysis[];
  idps: IndividualDevelopmentPlan[];
  enrollments: TrainingEnrollment[];
  config: TalentMatrixConfig;
  periodId: string;
  periodLabel: string;
  actorUid: string;
  locale: Locale;
}): TalentAssessment {
  const {
    companyId,
    employee,
    employees,
    department,
    position,
    evaluations,
    objectives,
    tasks,
    skillsGaps,
    idps,
    enrollments,
    config,
    periodId,
    periodLabel,
    actorUid,
    locale,
  } = params;

  // 1. Performance Axis: Approved evaluations ONLY
  const approvedEvals = evaluations
    .filter(
      (ev) =>
        ev.employeeId === employee.id &&
        ev.status === 'approved' &&
        typeof ev.calculatedScore === 'number',
    )
    .sort((a, b) =>
      String(b.approvedAt || b.dueDate || '').localeCompare(String(a.approvedAt || a.dueDate || '')),
    );

  const normalizedScores = approvedEvals
    .map((e) => normalizeEvalTo100(e))
    .filter((v): v is number => v !== null);

  const performanceScore =
    normalizedScores.length > 0
      ? round1(
          normalizedScores.reduce((sum, s) => sum + s, 0) / normalizedScores.length,
        )
      : null;

  const performanceBand = scoreToBand(
    performanceScore,
    config.highMinScore,
    config.mediumMinScore,
  );

  const performanceEvidenceNotes =
    approvedEvals.length > 0
      ? locale === 'ar'
        ? `مستند إلى ${approvedEvals.length} تقييم/تقييمات أداء معتمدة تاريخياً (متوسط ${performanceScore}%).`
        : `Derived from ${approvedEvals.length} approved historical evaluation(s) (avg ${performanceScore}%).`
      : locale === 'ar'
        ? 'لا توجد تقييمات أداء معتمدة مكتملة لهذا الموظف؛ المسودات مستبعدة.'
        : 'No approved historical performance evaluations found; draft evaluations are excluded.';

  // 2. Potential Axis: Completely independent documented evidence signals
  const empEnrollments = enrollments.filter((e) => e.employeeId === employee.id && e.status !== 'cancelled');
  const completedEnrollments = empEnrollments.filter((e) => e.status === 'completed');
  const verifiedTrainings = completedEnrollments.filter((e) => e.verificationStatus === 'verified');
  const empGaps = skillsGaps.filter((g) => g.employeeId === employee.id);
  const empIdps = idps.filter((p) => p.employeeId === employee.id);
  const empObjectives = objectives.filter((o) => o.employeeId === employee.id);
  const empTasks = tasks.filter((t) => t.employeeId === employee.id);
  const directReportsCount = employees.filter((e) => e.managerEmployeeId === employee.id && e.status === 'active').length;

  // Signal 1: Learning Agility (verified training completion + rated learning)
  let learningAgility: number | null = null;
  if (empEnrollments.length > 0 || (employee.trainingHistory?.length ?? 0) > 0) {
    const completionRatio =
      empEnrollments.length > 0
        ? (completedEnrollments.length / empEnrollments.length) * 100
        : 65;
    const verificationBonus = verifiedTrainings.length > 0 ? 12 : 0;
    const historyBonus = Math.min(15, (employee.trainingHistory?.length ?? 0) * 5);
    learningAgility = round1(Math.min(100, completionRatio * 0.78 + verificationBonus + historyBonus));
  }

  // Signal 2: Competency Growth (demonstrated skills & certs vs documented gaps)
  let competencyGrowth: number | null = null;
  if (empGaps.length > 0) {
    const latestGap = empGaps[0];
    const demoCount = latestGap.demonstratedSkills?.length ?? 0;
    const gapCount = (latestGap.improvementSkills?.length ?? 0) + (latestGap.missingCompetencies?.length ?? 0);
    const total = demoCount + gapCount;
    if (total > 0) {
      competencyGrowth = round1(Math.min(100, (demoCount / total) * 100));
    }
  } else if ((employee.skills?.length ?? 0) > 0 && position) {
    const reqSet = new Set([
      ...(position.technicalCompetencies || []),
      ...(position.behavioralCompetencies || []),
      ...(position.requiredSkills || []),
    ].map((s) => s.trim().toLowerCase()));
    if (reqSet.size > 0) {
      const empSkillSet = new Set((employee.skills || []).map((s) => s.trim().toLowerCase()));
      let matched = 0;
      reqSet.forEach((req) => {
        if (empSkillSet.has(req)) matched += 1;
      });
      competencyGrowth = round1(Math.min(100, (matched / reqSet.size) * 100));
    }
  }

  // Signal 3: Complexity of Responsibilities Handled
  let responsibilityComplexity: number | null = null;
  if (position || empObjectives.length > 0) {
    const levelBase = position ? JOB_LEVEL_COMPLEXITY[position.jobLevel] ?? 65 : 60;
    const strategicCount = empObjectives.filter(
      (o) => o.objectiveType === 'strategic' || o.objectiveType === 'department',
    ).length;
    responsibilityComplexity = round1(Math.min(100, levelBase * 0.75 + Math.min(25, strategicCount * 10)));
  }

  // Signal 4: Leadership Competencies / Mentoring / Team Scope
  let leadershipEvidence: number | null = null;
  const leadershipKeywords = ['leader', 'mentor', 'coach', 'strategic', 'governance', 'قياد', 'إشراف', 'توجيه'];
  const hasLeadershipTraining = completedEnrollments.some(
    (e) =>
      e.deliveryMethod === 'leadership' ||
      e.deliveryMethod === 'mentoring' ||
      e.deliveryMethod === 'coaching',
  );
  const hasLeadershipSkills = [...(employee.skills || []), ...(employee.employmentHistory || [])].some((txt) =>
    leadershipKeywords.some((kw) => txt.toLowerCase().includes(kw)),
  );
  if (directReportsCount > 0 || hasLeadershipTraining || hasLeadershipSkills) {
    let base = 58;
    if (directReportsCount > 0) base += Math.min(22, directReportsCount * 6);
    if (hasLeadershipTraining) base += 18;
    if (hasLeadershipSkills) base += 12;
    leadershipEvidence = round1(Math.min(100, base));
  }

  // Signal 5: Consistent Delivery of Objectives & Tasks
  let objectiveConsistency: number | null = null;
  if (empObjectives.length > 0 || empTasks.length > 0) {
    const avgObjProg =
      empObjectives.length > 0
        ? empObjectives.reduce((s, o) => s + (o.progressPercent || 0), 0) / empObjectives.length
        : null;
    const completedTasksCount = empTasks.filter((t) => t.status === 'completed').length;
    const taskRate = empTasks.length > 0 ? (completedTasksCount / empTasks.length) * 100 : null;
    if (avgObjProg !== null && taskRate !== null) {
      objectiveConsistency = round1(avgObjProg * 0.55 + taskRate * 0.45);
    } else {
      objectiveConsistency = round1((avgObjProg ?? taskRate) as number);
    }
  }

  // Signal 6: Development Plan (IDP) Progress
  let idpProgress: number | null = null;
  if (empIdps.length > 0) {
    const avgIdp = empIdps.reduce((s, p) => s + (p.progressPercent || 0), 0) / empIdps.length;
    const completedBonus = empIdps.some((p) => p.approvalStatus === 'completed') ? 10 : 0;
    idpProgress = round1(Math.min(100, avgIdp + completedBonus));
  }

  // Signal 7: Demonstrated Ability to Handle Additional Responsibilities (Milestones / Stretch Initiatives)
  let additionalResponsibilities: number | null = null;
  const milestoneTasks = empTasks.filter((t) => t.isMilestone);
  const stretchObjs = empObjectives.filter((o) => o.objectiveType === 'development' || o.scope === 'company');
  if (milestoneTasks.length > 0 || stretchObjs.length > 0) {
    const completedMilestones = milestoneTasks.filter((t) => t.status === 'completed').length;
    const milestoneScore = milestoneTasks.length > 0 ? (completedMilestones / milestoneTasks.length) * 100 : 70;
    const stretchBonus = Math.min(20, stretchObjs.length * 10);
    additionalResponsibilities = round1(Math.min(100, milestoneScore * 0.8 + stretchBonus));
  }

  const potentialSignals: TalentPotentialSignals = {
    learningAgility,
    competencyGrowth,
    responsibilityComplexity,
    leadershipEvidence,
    objectiveConsistency,
    idpProgress,
    additionalResponsibilities,
  };

  const availableValues = Object.values(potentialSignals).filter((v): v is number => v !== null);
  const potentialEvidenceCount = availableValues.length;

  const potentialInsufficientReasons: string[] = [];
  if (learningAgility === null) {
    potentialInsufficientReasons.push(
      locale === 'ar' ? 'نقص سجلات التدريب أو سرعة التعلم الموثقة' : 'No documented training or learning agility records',
    );
  }
  if (competencyGrowth === null) {
    potentialInsufficientReasons.push(
      locale === 'ar' ? 'نقص تحليل فجوات المهارات أو توثيق الكفاءات' : 'No skills-gap or documented competency comparison',
    );
  }
  if (objectiveConsistency === null) {
    potentialInsufficientReasons.push(
      locale === 'ar' ? 'نقص سجل تسليم الأهداف والمهام' : 'No objective or task delivery history',
    );
  }
  if (idpProgress === null) {
    potentialInsufficientReasons.push(
      locale === 'ar' ? 'لا توجد خطة تطوير فردية (IDP) مسجلة' : 'No Individual Development Plan (IDP) recorded',
    );
  }

  let potentialScore: number | null = null;
  let potentialBand: NineBoxAxisBand = 'insufficient_evidence';
  if (potentialEvidenceCount >= config.minPotentialSignalsRequired) {
    potentialScore = round1(
      availableValues.reduce((sum, val) => sum + val, 0) / availableValues.length,
    );
    potentialBand = scoreToBand(potentialScore, config.highMinScore, config.mediumMinScore);
  }

  const computedBoxKey = resolveBoxKey(performanceBand, potentialBand);

  let promotionReadiness: PromotionReadinessStatus = 'insufficient_evidence';
  if (computedBoxKey === 'high_perf_high_pot') {
    promotionReadiness = 'ready_for_consideration';
  } else if (computedBoxKey === 'high_perf_med_pot' || computedBoxKey === 'med_perf_high_pot') {
    promotionReadiness = 'developing_readiness';
  } else if (computedBoxKey !== 'insufficient_evidence') {
    promotionReadiness = 'not_ready';
  }

  const requiresAdditionalDevelopment =
    computedBoxKey === 'insufficient_evidence' ||
    performanceBand !== 'high' ||
    potentialBand === 'developing';

  const avgIdp =
    empIdps.length > 0
      ? round1(empIdps.reduce((s, p) => s + p.progressPercent, 0) / empIdps.length)
      : null;

  return {
    id: `ta_${periodId}_${employee.id}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120),
    companyId,
    employeeId: employee.id,
    linkedEmployeeUserId: employee.linkedUserId || '',
    departmentId: employee.departmentId,
    branchId: employee.branchId || '',
    positionId: employee.positionId || '',
    jobFamily: position?.jobFamily || '',
    jobLevel: position?.jobLevel,
    employmentStatus: employee.status,
    managerEmployeeId: employee.managerEmployeeId || '',
    periodId,
    periodLabel,
    performanceScore,
    performanceBand,
    performanceSourceEvalIds: approvedEvals.map((e) => e.id).slice(0, 25),
    performanceEvidenceNotes,
    potentialScore,
    potentialBand,
    potentialSignals,
    potentialEvidenceCount,
    potentialInsufficientReasons: potentialInsufficientReasons.slice(0, 15),
    computedBoxKey,
    finalBoxKey: computedBoxKey,
    promotionReadiness,
    requiresAdditionalDevelopment,
    manualOverrideApplied: false,
    approvalStatus: 'pending_hr_approval',
    evidenceSnapshot: {
      employeeName: employee.fullName,
      employeeNameAr: employee.fullNameAr,
      employeeNumber: employee.employeeNumber,
      departmentName: department?.name || employee.departmentId,
      positionTitle: position?.title || 'Unassigned Position',
      approvedEvalCount: approvedEvals.length,
      latestApprovedEvalScore: normalizedScores[0] ?? null,
      avgIdpProgress: avgIdp,
      completedTasksCount: empTasks.filter((t) => t.status === 'completed').length,
      verifiedTrainingCount: verifiedTrainings.length,
    },
    createdBy: actorUid,
    createdAt: '',
    updatedAt: '',
  };
}

/**
 * Aggregates required position competencies vs documented employee skills & certifications.
 */
export function computeWorkforceCapabilityMap(params: {
  employees: Employee[];
  departments: Department[];
  positions: Position[];
  trainingCatalog: TrainingCatalogCourse[];
  locale: Locale;
}): WorkforceCapabilityMapSummary {
  const { employees, departments, positions, trainingCatalog } = params;

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const activeEmployees = employees.filter((e) => e.status === 'active' || e.status === 'on_leave');
  const activePositions = positions.filter((p) => p.approvalStatus !== 'archived');

  const competencyPositionsCount = new Map<string, { label: string; count: number }>();
  const certRequiredCount = new Map<string, number>();

  activePositions.forEach((pos) => {
    const combined = [
      ...(pos.technicalCompetencies || []),
      ...(pos.behavioralCompetencies || []),
      ...(pos.requiredSkills || []),
    ];
    const seenInPos = new Set<string>();
    combined.forEach((c) => {
      const clean = c.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seenInPos.has(key)) return;
      seenInPos.add(key);
      const prev = competencyPositionsCount.get(key);
      competencyPositionsCount.set(key, {
        label: prev?.label || clean,
        count: (prev?.count || 0) + 1,
      });
    });

    (pos.certifications || []).forEach((cert) => {
      const key = cert.trim().toLowerCase();
      if (key) certRequiredCount.set(key, (certRequiredCount.get(key) || 0) + 1);
    });
  });

  const topCompetencies = Array.from(competencyPositionsCount.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((x) => x.label);

  const heatmapCells: WorkforceCapabilityMapSummary['heatmapCells'] = [];
  const departmentCoverage: WorkforceCapabilityMapSummary['departmentCoverage'] = [];

  const deptIds = Array.from(
    new Set([
      ...departments.filter((d) => d.status === 'active').map((d) => d.id),
      ...activeEmployees.map((e) => e.departmentId),
    ]),
  );

  let totalMatchedChecks = 0;
  let totalRequiredChecks = 0;
  let totalCertMatches = 0;
  let totalCertReqs = 0;

  deptIds.forEach((deptId) => {
    const dept = deptMap.get(deptId);
    const deptEmps = activeEmployees.filter((e) => e.departmentId === deptId);
    const deptPositions = activePositions.filter((p) => p.departmentId === deptId);

    const deptReqSkills = new Set<string>();
    const deptReqCerts = new Set<string>();
    deptPositions.forEach((p) => {
      [...(p.technicalCompetencies || []), ...(p.behavioralCompetencies || []), ...(p.requiredSkills || [])].forEach((s) => {
        if (s.trim()) deptReqSkills.add(s.trim().toLowerCase());
      });
      (p.certifications || []).forEach((c) => {
        if (c.trim()) deptReqCerts.add(c.trim().toLowerCase());
      });
    });

    // Heatmap cells for top competencies
    topCompetencies.forEach((comp) => {
      const key = comp.toLowerCase();
      const reqCount = deptPositions.filter((p) =>
        [...(p.technicalCompetencies || []), ...(p.behavioralCompetencies || []), ...(p.requiredSkills || [])]
          .map((x) => x.trim().toLowerCase())
          .includes(key),
      ).length;

      const empsWithSkill = deptEmps.filter((e) =>
        (e.skills || []).some((s) => s.trim().toLowerCase() === key),
      ).length;

      const coveragePercent =
        deptEmps.length > 0 ? Math.round((empsWithSkill / deptEmps.length) * 100) : 0;

      heatmapCells.push({
        departmentId: deptId,
        departmentName: dept?.name || deptId,
        competency: comp,
        requiredByPositionsCount: reqCount,
        employeesInDept: deptEmps.length,
        employeesDemonstrating: empsWithSkill,
        coveragePercent,
        gapCount: Math.max(0, reqCount > 0 ? deptEmps.length - empsWithSkill : 0),
      });
    });

    let deptSkillMatches = 0;
    let deptSkillTotal = 0;
    let deptCertMatch = 0;
    let deptCertTotal = 0;
    const missingSkillFreq = new Map<string, number>();

    deptEmps.forEach((emp) => {
      const pos = activePositions.find((p) => p.id === emp.positionId);
      const reqSkills = pos
        ? Array.from(
            new Set(
              [...(pos.technicalCompetencies || []), ...(pos.behavioralCompetencies || []), ...(pos.requiredSkills || [])]
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          )
        : Array.from(deptReqSkills);

      const empSkills = new Set((emp.skills || []).map((s) => s.trim().toLowerCase()));
      reqSkills.forEach((req) => {
        deptSkillTotal += 1;
        totalRequiredChecks += 1;
        if (empSkills.has(req.toLowerCase())) {
          deptSkillMatches += 1;
          totalMatchedChecks += 1;
        } else {
          missingSkillFreq.set(req, (missingSkillFreq.get(req) || 0) + 1);
        }
      });

      const reqCerts = pos?.certifications || Array.from(deptReqCerts);
      const empCerts = new Set((emp.certifications || []).map((c) => c.trim().toLowerCase()));
      reqCerts.forEach((cert) => {
        deptCertTotal += 1;
        totalCertReqs += 1;
        if (empCerts.has(cert.trim().toLowerCase())) {
          deptCertMatch += 1;
          totalCertMatches += 1;
        }
      });
    });

    const topMissing = Array.from(missingSkillFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([skill]) => skill);

    departmentCoverage.push({
      departmentId: deptId,
      departmentName: dept?.name || deptId,
      employeeCount: deptEmps.length,
      competencyCoveragePercent:
        deptSkillTotal > 0 ? Math.round((deptSkillMatches / deptSkillTotal) * 100) : 0,
      certificationCoveragePercent:
        deptCertTotal > 0 ? Math.round((deptCertMatch / deptCertTotal) * 100) : 0,
      criticalShortagesCount: missingSkillFreq.size,
      topMissingSkills: topMissing,
    });
  });

  // Critical shortages across organization
  const criticalShortages: WorkforceCapabilityMapSummary['criticalShortages'] = Array.from(
    competencyPositionsCount.entries(),
  )
    .map(([key, info]) => {
      const empsWithSkill = activeEmployees.filter((e) =>
        (e.skills || []).some((s) => s.trim().toLowerCase() === key),
      ).length;
      const targetNeed = Math.max(info.count, 1);
      const shortageGap = Math.max(0, targetNeed - empsWithSkill);
      const recommendedTraining = trainingCatalog
        .filter(
          (c) =>
            c.status === 'active' &&
            (c.skillsAddressed || []).some((s) => s.toLowerCase().includes(key) || key.includes(s.toLowerCase())),
        )
        .slice(0, 3)
        .map((c) => c.title);

      return {
        skill: info.label,
        positionsRequiring: info.count,
        employeesWithSkill: empsWithSkill,
        shortageGap,
        recommendedTraining,
      };
    })
    .filter((s) => s.shortageGap > 0)
    .sort((a, b) => b.shortageGap - a.shortageGap)
    .slice(0, 12);

  // Position-level qualification & competency gaps
  const positionGaps: WorkforceCapabilityMapSummary['positionGaps'] = activePositions.map((pos) => {
    const posEmps = activeEmployees.filter((e) => e.positionId === pos.id);
    const reqSkills = Array.from(
      new Set(
        [...(pos.technicalCompetencies || []), ...(pos.behavioralCompetencies || []), ...(pos.requiredSkills || [])]
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    );
    const reqCerts = (pos.certifications || []).filter(Boolean);

    let matchSum = 0;
    const missingSet = new Set<string>();
    const missingCertSet = new Set<string>();

    if (posEmps.length === 0) {
      reqSkills.forEach((s) => missingSet.add(s));
      reqCerts.forEach((c) => missingCertSet.add(c));
    } else {
      posEmps.forEach((emp) => {
        const empSkills = new Set((emp.skills || []).map((s) => s.trim().toLowerCase()));
        const empCerts = new Set((emp.certifications || []).map((c) => c.trim().toLowerCase()));
        let matched = 0;
        reqSkills.forEach((r) => {
          if (empSkills.has(r.toLowerCase())) {
            matched += 1;
          } else {
            missingSet.add(r);
          }
        });
        reqCerts.forEach((c) => {
          if (!empCerts.has(c.trim().toLowerCase())) missingCertSet.add(c);
        });
        matchSum += reqSkills.length > 0 ? (matched / reqSkills.length) * 100 : 100;
      });
    }

    const avgMatch = posEmps.length > 0 ? Math.round(matchSum / posEmps.length) : 0;
    const qualificationGapSummary =
      posEmps.length === 0
        ? `Vacant position requiring ${pos.requiredExperienceYears}+ yrs experience`
        : `${posEmps.length} incumbent(s) · ${reqSkills.length} competencies · ${pos.requiredExperienceYears}+ yrs target`;

    return {
      positionId: pos.id,
      positionTitle: pos.title,
      departmentId: pos.departmentId,
      departmentName: deptMap.get(pos.departmentId)?.name || pos.departmentId,
      requiredExperienceYears: pos.requiredExperienceYears,
      avgEmployeeSkillsMatchPercent: avgMatch,
      missingCompetencies: Array.from(missingSet).slice(0, 8),
      missingCertifications: Array.from(missingCertSet).slice(0, 6),
      qualificationGapSummary,
    };
  });

  return {
    totalPositionsAnalyzed: activePositions.length,
    totalEmployeesInScope: activeEmployees.length,
    overallCompetencyCoveragePercent:
      totalRequiredChecks > 0 ? Math.round((totalMatchedChecks / totalRequiredChecks) * 100) : 0,
    certificationCoveragePercent:
      totalCertReqs > 0 ? Math.round((totalCertMatches / totalCertReqs) * 100) : 0,
    topCompetencies,
    heatmapCells,
    departmentCoverage,
    criticalShortages,
    positionGaps,
  };
}

function yearsBetween(hireDateStr?: string): number | null {
  if (!hireDateStr) return null;
  const d = new Date(hireDateStr);
  if (Number.isNaN(d.getTime())) return null;
  const diffMs = Date.now() - d.getTime();
  return Math.max(0, diffMs / (1000 * 60 * 60 * 24 * 365.25));
}

/**
 * Organization-wide & department-level Retention Intelligence.
 * Strictly prohibits individual resignation predictions, flight-risk scores on individuals,
 * or protected characteristics. Enforces MIN_RETENTION_AGGREGATION_THRESHOLD = 3.
 */
export function computeRetentionIntelligence(params: {
  employees: Employee[];
  departments: Department[];
  retentionRecords: RetentionObservationRecord[];
  successionPlans: SuccessionPlan[];
  enrollments: TrainingEnrollment[];
  idps: IndividualDevelopmentPlan[];
  locale: Locale;
}): RetentionIntelligenceSummary {
  const {
    employees,
    departments,
    retentionRecords,
    successionPlans,
    enrollments,
    idps,
    locale,
  } = params;

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const activeEmps = employees.filter((e) => e.status === 'active' || e.status === 'on_leave');
  const exitedEmps = employees.filter((e) =>
    ['resigned', 'terminated', 'retired'].includes(e.status),
  );

  // Tenure distribution across active employees
  const buckets: TenureBucket[] = [
    { key: 'under_1y', label: '< 1 Year', labelAr: 'أقل من سنة', count: 0, sharePercent: 0 },
    { key: '1_to_3y', label: '1–3 Years', labelAr: '1–3 سنوات', count: 0, sharePercent: 0 },
    { key: '3_to_5y', label: '3–5 Years', labelAr: '3–5 سنوات', count: 0, sharePercent: 0 },
    { key: 'over_5y', label: '5+ Years', labelAr: 'أكثر من 5 سنوات', count: 0, sharePercent: 0 },
    { key: 'unknown', label: 'Unspecified Hire Date', labelAr: 'تاريخ التعيين غير محدد', count: 0, sharePercent: 0 },
  ];

  activeEmps.forEach((emp) => {
    const yrs = yearsBetween(emp.hireDate);
    if (yrs === null) buckets[4].count += 1;
    else if (yrs < 1) buckets[0].count += 1;
    else if (yrs < 3) buckets[1].count += 1;
    else if (yrs < 5) buckets[2].count += 1;
    else buckets[3].count += 1;
  });

  buckets.forEach((b) => {
    b.sharePercent = activeEmps.length > 0 ? round1((b.count / activeEmps.length) * 100) : 0;
  });

  // Historical records + live employee exit records combined
  const totalRecordExits = retentionRecords.reduce(
    (s, r) => s + r.voluntaryExits + r.involuntaryExits + r.retirements,
    0,
  );
  const totalHistoricalExits = Math.max(exitedEmps.length, totalRecordExits);
  const orgAvgHeadcount =
    retentionRecords.length > 0
      ? retentionRecords.reduce((s, r) => s + (r.headcountStart + r.headcountEnd) / 2, 0) /
        Math.max(1, new Set(retentionRecords.map((r) => r.periodLabel)).size)
      : activeEmps.length + exitedEmps.length;

  const orgCanShow = activeEmps.length + exitedEmps.length >= MIN_RETENTION_AGGREGATION_THRESHOLD || retentionRecords.length > 0;
  const organizationTurnoverRate =
    orgCanShow && orgAvgHeadcount > 0
      ? round1(Math.min(100, (totalHistoricalExits / orgAvgHeadcount) * 100))
      : null;
  const organizationStabilityRate =
    organizationTurnoverRate !== null ? round1(Math.max(0, 100 - organizationTurnoverRate)) : null;

  const internalTransfersFromRecords = retentionRecords.reduce(
    (s, r) => s + r.internalTransfersIn + r.internalTransfersOut,
    0,
  );
  const transferKeywords = ['transfer', 'promotion', 'moved', 'نقل', 'ترقية'];
  const transfersFromHistory = employees.reduce(
    (s, e) =>
      s +
      (e.employmentHistory || []).filter((h) =>
        transferKeywords.some((kw) => h.toLowerCase().includes(kw)),
      ).length,
    0,
  );
  const internalTransfersTotal = Math.max(internalTransfersFromRecords, transfersFromHistory);

  const participatingIds = new Set([
    ...enrollments.filter((e) => e.status !== 'cancelled').map((e) => e.employeeId),
    ...idps.map((p) => p.employeeId),
  ]);
  const trainingParticipationRate =
    activeEmps.length > 0 ? round1((participatingIds.size / activeEmps.length) * 100) : 0;

  const surveyScores = retentionRecords
    .map((r) => r.engagementSurveyScore)
    .filter((v): v is number => typeof v === 'number');
  const avgEngagementScore =
    surveyScores.length > 0
      ? round1(surveyScores.reduce((a, b) => a + b, 0) / surveyScores.length)
      : null;

  // Department-level stats with strict MIN_RETENTION_AGGREGATION_THRESHOLD privacy guard
  const allDeptIds = Array.from(
    new Set([
      ...departments.filter((d) => d.status === 'active').map((d) => d.id),
      ...employees.map((e) => e.departmentId),
      ...retentionRecords.map((r) => r.departmentId),
    ]),
  );

  const themeFreq = new Map<string, number>();
  retentionRecords.forEach((r) => {
    (r.documentedConcernThemes || []).forEach((theme) => {
      const clean = theme.trim();
      if (clean) themeFreq.set(clean, (themeFreq.get(clean) || 0) + 1);
    });
  });

  const departmentStats: DepartmentRetentionStat[] = allDeptIds.map((deptId) => {
    const dept = deptMap.get(deptId);
    const deptAllEmps = employees.filter((e) => e.departmentId === deptId);
    const deptActive = deptAllEmps.filter((e) => e.status === 'active' || e.status === 'on_leave');
    const deptExited = deptAllEmps.filter((e) =>
      ['resigned', 'terminated', 'retired'].includes(e.status),
    );
    const deptRecs = retentionRecords.filter((r) => r.departmentId === deptId);
    const deptCritCount = successionPlans.filter((sp) => sp.departmentId === deptId).length;

    const recordHeadcount =
      deptRecs.length > 0
        ? Math.max(...deptRecs.map((r) => Math.max(r.headcountStart, r.headcountEnd)))
        : 0;
    const effectivePopulation = Math.max(deptAllEmps.length, recordHeadcount);
    const suppressedForPrivacy = effectivePopulation > 0 && effectivePopulation < MIN_RETENTION_AGGREGATION_THRESHOLD;

    const recExits = deptRecs.reduce(
      (s, r) => s + r.voluntaryExits + r.involuntaryExits + r.retirements,
      0,
    );
    const exitedCount = Math.max(deptExited.length, recExits);

    let turnoverRatePercent: number | null = null;
    let stabilityRatePercent: number | null = null;
    if (!suppressedForPrivacy && effectivePopulation >= MIN_RETENTION_AGGREGATION_THRESHOLD) {
      const denom = Math.max(1, recordHeadcount || deptAllEmps.length);
      turnoverRatePercent = round1(Math.min(100, (exitedCount / denom) * 100));
      stabilityRatePercent = round1(Math.max(0, 100 - turnoverRatePercent));
    }

    const deptTransfers = Math.max(
      deptRecs.reduce((s, r) => s + r.internalTransfersIn + r.internalTransfersOut, 0),
      deptAllEmps.reduce(
        (s, e) =>
          s +
          (e.employmentHistory || []).filter((h) =>
            transferKeywords.some((kw) => h.toLowerCase().includes(kw)),
          ).length,
        0,
      ),
    );

    const deptParticipants = new Set([
      ...enrollments
        .filter((e) => e.departmentId === deptId && e.status !== 'cancelled')
        .map((e) => e.employeeId),
      ...idps.filter((p) => p.departmentId === deptId).map((p) => p.employeeId),
    ]).size;

    const trainingParticipation =
      !suppressedForPrivacy && deptActive.length > 0
        ? round1((deptParticipants / deptActive.length) * 100)
        : null;

    const deptIdps = idps.filter((p) => p.departmentId === deptId);
    const avgIdpProg =
      !suppressedForPrivacy && deptIdps.length > 0
        ? round1(deptIdps.reduce((s, p) => s + p.progressPercent, 0) / deptIdps.length)
        : null;

    // Trend detection across chronological periods if >= 2 periods exist
    let trendDirection: DepartmentRetentionStat['trendDirection'] = 'insufficient_data';
    if (!suppressedForPrivacy && deptRecs.length >= 2) {
      const sorted = [...deptRecs].sort((a, b) => a.periodLabel.localeCompare(b.periodLabel));
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const firstRate =
        first.headcountStart > 0
          ? ((first.voluntaryExits + first.involuntaryExits) / first.headcountStart) * 100
          : 0;
      const lastRate =
        last.headcountStart > 0
          ? ((last.voluntaryExits + last.involuntaryExits) / last.headcountStart) * 100
          : 0;
      if (lastRate - firstRate > 2) trendDirection = 'declining';
      else if (firstRate - lastRate > 2) trendDirection = 'improving';
      else trendDirection = 'stable';
    } else if (!suppressedForPrivacy && turnoverRatePercent !== null) {
      trendDirection = turnoverRatePercent > 15 ? 'declining' : 'stable';
    }

    return {
      departmentId: deptId,
      departmentName: dept?.name || deptId,
      totalRecords: deptRecs.length,
      activeCount: deptActive.length,
      exitedCount: suppressedForPrivacy ? 0 : exitedCount,
      turnoverRatePercent,
      stabilityRatePercent,
      internalTransfersCount: suppressedForPrivacy ? 0 : deptTransfers,
      trainingParticipationRate: trainingParticipation,
      avgIdpProgress: avgIdpProg,
      criticalRolesCount: deptCritCount,
      suppressedForPrivacy,
      suppressionReason: suppressedForPrivacy
        ? locale === 'ar'
          ? `تم حجب التفصيل لحماية الخصوصية (الحد الأدنى للمجموعة ${MIN_RETENTION_AGGREGATION_THRESHOLD} أفراد).`
          : `Granular breakdown suppressed for privacy (minimum cohort size: ${MIN_RETENTION_AGGREGATION_THRESHOLD}).`
        : undefined,
      trendDirection,
    };
  });

  const deptStatMap = new Map(departmentStats.map((ds) => [ds.departmentId, ds]));

  const criticalRoleRetentionExposure = successionPlans.map((sp) => {
    const ds = deptStatMap.get(sp.departmentId);
    return {
      positionId: sp.positionId,
      positionTitle: sp.positionTitle,
      departmentName: ds?.departmentName || sp.departmentId,
      criticality: sp.criticality,
      coverageStatus: sp.coverageStatus,
      deptTurnoverRate: ds?.suppressedForPrivacy ? null : ds?.turnoverRatePercent ?? null,
      suppressedForPrivacy: ds?.suppressedForPrivacy ?? false,
    };
  });

  const aggregatedRiskIndicators: RetentionIntelligenceSummary['aggregatedRiskIndicators'] = [];

  departmentStats
    .filter((d) => !d.suppressedForPrivacy && (d.turnoverRatePercent ?? 0) >= 15)
    .forEach((d) => {
      aggregatedRiskIndicators.push({
        indicator: `${d.departmentName}: Elevated historical turnover (${d.turnoverRatePercent}%) across ${d.exitedCount} recorded exit(s).`,
        indicatorAr: `${d.departmentName}: معدل دوران تاريخي مرتفع (${d.turnoverRatePercent}%) عبر ${d.exitedCount} حالة خروج مسجلة.`,
        evidenceType: 'historical_fact',
        severity: (d.turnoverRatePercent ?? 0) >= 22 ? 'high' : 'moderate',
        recommendedIntervention:
          'Conduct structured stay-interviews at team level, review workload distribution, and clarify internal career pathways.',
        recommendedInterventionAr:
          'إجراء مقابلات استبقاء منظمة على مستوى الفريق ومراجعة توزيع أعباء العمل وتوضيح المسارات المهنية الداخلية.',
      });
    });

  const uncoveredCritical = successionPlans.filter((sp) => sp.coverageStatus === 'no_identified_successor');
  if (uncoveredCritical.length > 0) {
    aggregatedRiskIndicators.push({
      indicator: `${uncoveredCritical.length} critical position(s) currently have no identified internal successor.`,
      indicatorAr: `${uncoveredCritical.length} وظيفة/وظائف حرجة ليس لها بديل داخلي محدد حالياً.`,
      evidenceType: 'historical_fact',
      severity: 'high',
      recommendedIntervention:
        'Link high-potential internal candidates to targeted succession IDPs and knowledge-transfer mentoring.',
      recommendedInterventionAr:
        'ربط الكفاءات الداخلية ذات الإمكانات المرتفعة بخطط تطوير تعاقبية وبرامج نقل المعرفة والإرشاد.',
    });
  }

  if (trainingParticipationRate < 50 && activeEmps.length >= MIN_RETENTION_AGGREGATION_THRESHOLD) {
    aggregatedRiskIndicators.push({
      indicator: `Organization-wide training/IDP participation is ${trainingParticipationRate}%, indicating underutilized development engagement.`,
      indicatorAr: `نسبة المشاركة في التدريب وخطط التطوير تبلغ ${trainingParticipationRate}%، مما يشير إلى الحاجة لتعزيز التطوير المهني.`,
      evidenceType: 'statistical_trend',
      severity: 'moderate',
      recommendedIntervention:
        'Schedule manager development check-ins and align Role-based IDPs to priority skill shortages.',
      recommendedInterventionAr:
        'جدولة جلسات متابعة تطويرية مع المديرين ومواءمة خطط التطوير مع فجوات المهارات ذات الأولوية.',
    });
  }

  const methodologyDisclaimer =
    locale === 'ar'
      ? `منهجية ذكاء الاحتفاظ: تعتمد المؤشرات على البيانات التاريخية الموثقة والاتجاهات الإحصائية التجميعية فقط (الحد الأدنى للمجموعة ${MIN_RETENTION_AGGREGATION_THRESHOLD} أفراد لحماية الخصوصية). لا يُنشئ النظام تنبؤات فردية بالاستقالة ولا يصنّف أي موظف كخطر تسرب فردي.`
      : `Retention Methodology: Metrics reflect documented historical records and aggregated statistical trends only (minimum group threshold: ${MIN_RETENTION_AGGREGATION_THRESHOLD} individuals for privacy). TalentPulse never generates individual resignation predictions or personal flight-risk scores.`;

  return {
    minAggregationThreshold: MIN_RETENTION_AGGREGATION_THRESHOLD,
    totalActiveHeadcount: activeEmps.length,
    totalHistoricalExits,
    organizationTurnoverRate,
    organizationStabilityRate,
    internalTransfersTotal,
    trainingParticipationRate,
    avgEngagementScore,
    tenureDistribution: buckets,
    departmentStats,
    criticalRoleRetentionExposure,
    aggregatedRiskIndicators,
    documentedThemes: Array.from(themeFreq.entries())
      .map(([theme, count]) => ({ theme, count }))
      .sort((a, b) => b.count - a.count),
    methodologyDisclaimer,
  };
}

export function computeTalentDashboardMetrics(params: {
  employees: Employee[];
  departments: Department[];
  assessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
  capabilityMap: WorkforceCapabilityMapSummary;
  idps: IndividualDevelopmentPlan[];
}): TalentDashboardMetrics {
  const { employees, departments, assessments, successionPlans, capabilityMap, idps } = params;

  const boxCounts: TalentDashboardMetrics['boxCounts'] = {
    high_perf_high_pot: 0,
    high_perf_med_pot: 0,
    high_perf_dev_pot: 0,
    med_perf_high_pot: 0,
    med_perf_med_pot: 0,
    med_perf_dev_pot: 0,
    dev_perf_high_pot: 0,
    dev_perf_med_pot: 0,
    dev_perf_dev_pot: 0,
    insufficient_evidence: 0,
  };

  assessments.forEach((a) => {
    const key = a.finalBoxKey || 'insufficient_evidence';
    boxCounts[key] = (boxCounts[key] || 0) + 1;
  });

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const scopedDeptIds = Array.from(
    new Set([
      ...departments.filter((d) => d.status === 'active').map((d) => d.id),
      ...employees.map((e) => e.departmentId),
      ...assessments.map((a) => a.departmentId),
    ]),
  );

  const departmentDistribution = scopedDeptIds.map((deptId) => {
    const dept = deptMap.get(deptId);
    const deptEmps = employees.filter((e) => e.departmentId === deptId);
    const deptAssess = assessments.filter((a) => a.departmentId === deptId);
    const deptIdps = idps.filter((p) => p.departmentId === deptId);

    return {
      departmentId: deptId,
      departmentName: dept?.name || deptId,
      employeesCount: deptEmps.length,
      assessedCount: deptAssess.length,
      highPerfCount: deptAssess.filter((a) => a.performanceBand === 'high').length,
      highPotCount: deptAssess.filter((a) => a.potentialBand === 'high').length,
      needsDevCount: deptAssess.filter((a) => a.requiresAdditionalDevelopment).length,
      avgIdpProgress:
        deptIdps.length > 0
          ? Math.round(deptIdps.reduce((s, p) => s + p.progressPercent, 0) / deptIdps.length)
          : 0,
    };
  });

  const avgIdpProgress =
    idps.length > 0
      ? Math.round(idps.reduce((s, p) => s + p.progressPercent, 0) / idps.length)
      : 0;

  return {
    totalAssessed: assessments.length,
    totalInScopeEmployees: employees.length,
    highPerformingCount: assessments.filter((a) => a.performanceBand === 'high').length,
    highPotentialCount: assessments.filter((a) => a.potentialBand === 'high').length,
    readyForPromotionCount: assessments.filter(
      (a) => a.promotionReadiness === 'ready_for_consideration',
    ).length,
    requiresDevelopmentCount: assessments.filter((a) => a.requiresAdditionalDevelopment).length,
    insufficientEvidenceCount: assessments.filter(
      (a) => a.finalBoxKey === 'insufficient_evidence',
    ).length,
    criticalPositionsTotal: successionPlans.length,
    criticalPositionsWithoutSuccessor: successionPlans.filter(
      (sp) => sp.coverageStatus === 'no_identified_successor',
    ).length,
    skillsCoveragePercent: capabilityMap.overallCompetencyCoveragePercent,
    avgIdpProgress,
    boxCounts,
    departmentDistribution,
  };
}

/**
 * Isolated Demo Dataset for Phase 3.4 Talent & Retention Intelligence.
 * Tagged with isDemo: true; never writes to or modifies LIVE Firestore state.
 */
export function buildDemoTalentData(params: {
  companyId: string;
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  locale: Locale;
}): {
  demoEmployees: Employee[];
  demoDepartments: Department[];
  demoPositions: Position[];
  demoEvaluations: EmployeeEvaluation[];
  demoIdps: IndividualDevelopmentPlan[];
  demoEnrollments: TrainingEnrollment[];
  demoAssessments: TalentAssessment[];
  demoSuccessionPlans: SuccessionPlan[];
  demoRetentionRecords: RetentionObservationRecord[];
} {
  const { companyId, locale } = params;

  const demoDepartments: Department[] = [
    {
      id: 'demo_dept_eng',
      companyId,
      name: locale === 'ar' ? 'الهندسة والمنصات الرقمية' : 'Engineering & Digital Platforms',
      nameAr: 'الهندسة والمنصات الرقمية',
      code: 'ENG',
      headcountTarget: 18,
      currentHeadcount: 14,
      status: 'active',
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_dept_ops',
      companyId,
      name: locale === 'ar' ? 'العمليات والجودة' : 'Operations & Quality',
      nameAr: 'العمليات والجودة',
      code: 'OPS',
      headcountTarget: 22,
      currentHeadcount: 19,
      status: 'active',
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_dept_fin',
      companyId,
      name: locale === 'ar' ? 'المالية والمخاطر' : 'Finance & Risk Governance',
      nameAr: 'المالية والمخاطر',
      code: 'FIN',
      headcountTarget: 8,
      currentHeadcount: 2, // Intentionally < 3 to demonstrate privacy threshold suppression!
      status: 'active',
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoPositions: Position[] = [
    {
      id: 'demo_pos_vp_eng',
      companyId,
      title: locale === 'ar' ? 'مدير أول هندسة المنصات' : 'Director of Platform Engineering',
      titleAr: 'مدير أول هندسة المنصات',
      code: 'DIR-ENG',
      departmentId: 'demo_dept_eng',
      jobFamily: 'Technology',
      jobLevel: 'director',
      approvedCount: 1,
      occupiedCount: 1,
      requiredExperienceYears: 8,
      technicalCompetencies: ['Cloud Architecture', 'Security Governance', 'System Reliability'],
      behavioralCompetencies: ['Executive Leadership', 'Strategic Planning', 'Cross-Team Mentoring'],
      certifications: ['AWS Solutions Architect', 'ISO 27001 Lead'],
      requiredSkills: ['Cloud Architecture', 'Executive Leadership', 'System Reliability'],
      aiGenerated: false,
      approvalStatus: 'approved',
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_pos_lead_ops',
      companyId,
      title: locale === 'ar' ? 'قائد التميز التشغيلي' : 'Operational Excellence Lead',
      titleAr: 'قائد التميز التشغيلي',
      code: 'LEAD-OPS',
      departmentId: 'demo_dept_ops',
      jobFamily: 'Operations',
      jobLevel: 'lead',
      approvedCount: 2,
      occupiedCount: 2,
      requiredExperienceYears: 6,
      technicalCompetencies: ['Lean Six Sigma', 'Process Analytics', 'Quality Auditing'],
      behavioralCompetencies: ['Stakeholder Alignment', 'Coaching'],
      certifications: ['Six Sigma Black Belt'],
      requiredSkills: ['Lean Six Sigma', 'Process Analytics', 'Quality Auditing'],
      aiGenerated: false,
      approvalStatus: 'approved',
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_pos_risk_mgr',
      companyId,
      title: locale === 'ar' ? 'مدير الامتثال والمخاطر المالية' : 'Financial Risk & Compliance Manager',
      titleAr: 'مدير الامتثال والمخاطر المالية',
      code: 'MGR-FIN',
      departmentId: 'demo_dept_fin',
      jobFamily: 'Finance',
      jobLevel: 'manager',
      approvedCount: 1,
      occupiedCount: 1,
      requiredExperienceYears: 7,
      technicalCompetencies: ['Enterprise Risk Modeling', 'IFRS Compliance', 'Internal Controls'],
      behavioralCompetencies: ['Executive Reporting', 'Governance'],
      certifications: ['FRM', 'CPA'],
      requiredSkills: ['Enterprise Risk Modeling', 'IFRS Compliance', 'Internal Controls'],
      aiGenerated: false,
      approvalStatus: 'approved',
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoEmployees: Employee[] = [
    {
      id: 'demo_talent_1',
      companyId,
      employeeNumber: 'TP-1001',
      fullName: 'Layla Al-Mansoor',
      fullNameAr: 'ليلى المنصور',
      status: 'active',
      departmentId: 'demo_dept_eng',
      positionId: 'demo_pos_vp_eng',
      hireDate: '2020-03-15',
      skills: ['Cloud Architecture', 'System Reliability', 'Executive Leadership', 'Security Governance'],
      certifications: ['AWS Solutions Architect'],
      trainingHistory: ['Executive Leadership Cohort 2025', 'Enterprise Security Governance'],
      employmentHistory: ['Internal Promotion to Principal Lead (2024)'],
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_talent_2',
      companyId,
      employeeNumber: 'TP-1002',
      fullName: 'Tariq Al-Harbi',
      fullNameAr: 'طارق الحربي',
      status: 'active',
      departmentId: 'demo_dept_eng',
      positionId: 'demo_pos_vp_eng',
      managerEmployeeId: 'demo_talent_1',
      hireDate: '2023-06-01',
      skills: ['Cloud Architecture', 'System Reliability', 'Cross-Team Mentoring'],
      certifications: [],
      trainingHistory: ['Cloud Resilience Lab', 'Team Coaching Workshop'],
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_talent_3',
      companyId,
      employeeNumber: 'TP-1003',
      fullName: 'Nadia Al-Qahtani',
      fullNameAr: 'نادية القحطاني',
      status: 'active',
      departmentId: 'demo_dept_ops',
      positionId: 'demo_pos_lead_ops',
      hireDate: '2019-11-10',
      skills: ['Lean Six Sigma', 'Process Analytics', 'Quality Auditing', 'Stakeholder Alignment'],
      certifications: ['Six Sigma Black Belt'],
      trainingHistory: ['Operations Excellence Forum', 'ISO Quality Lead Auditor'],
      employmentHistory: ['Internal Transfer from Regional Plant (2023)'],
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_talent_4',
      companyId,
      employeeNumber: 'TP-1004',
      fullName: 'Omar Haddad',
      fullNameAr: 'عمر حداد',
      status: 'active',
      departmentId: 'demo_dept_ops',
      positionId: 'demo_pos_lead_ops',
      hireDate: '2024-02-01',
      skills: ['Process Analytics'],
      certifications: [],
      trainingHistory: [],
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_talent_5',
      companyId,
      employeeNumber: 'TP-1005',
      fullName: 'Reem Al-Zahrani',
      fullNameAr: 'ريم الزهراني',
      status: 'active',
      departmentId: 'demo_dept_eng',
      positionId: 'demo_pos_vp_eng',
      hireDate: '2025-10-15',
      skills: ['Cloud Architecture'],
      certifications: [],
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_talent_6',
      companyId,
      employeeNumber: 'TP-1006',
      fullName: 'Sami Al-Dossary',
      fullNameAr: 'سامي الدوسري',
      status: 'active',
      departmentId: 'demo_dept_fin',
      positionId: 'demo_pos_risk_mgr',
      hireDate: '2021-07-12',
      skills: ['IFRS Compliance', 'Internal Controls', 'Governance'],
      certifications: ['CPA'],
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_talent_exit_1',
      companyId,
      employeeNumber: 'TP-0942',
      fullName: 'Former Specialist A',
      fullNameAr: 'موظف سابق أ',
      status: 'resigned',
      departmentId: 'demo_dept_ops',
      positionId: 'demo_pos_lead_ops',
      hireDate: '2022-01-10',
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoEvaluations: EmployeeEvaluation[] = [
    {
      id: 'demo_eval_1',
      companyId,
      cycleId: 'demo_cyc_2026_h1',
      templateId: 'demo_tpl_leadership',
      frameworkId: 'demo_fw_enterprise',
      periodLabel: '2026 H1',
      cycleType: 'mid_year',
      employeeId: 'demo_talent_1',
      departmentId: 'demo_dept_eng',
      dueDate: '2026-06-30',
      status: 'approved',
      calculatedScore: 92,
      gradeLabel: 'Exceeds Expectations',
      approvedAt: '2026-06-28',
      snapshot: {
        employeeName: 'Layla Al-Mansoor',
        employeeNumber: 'TP-1001',
        departmentName: demoDepartments[0].name,
        positionTitle: demoPositions[0].title,
        templateTitle: 'Leadership Core',
        frameworkName: 'Enterprise',
        scaleMin: 0,
        scaleMax: 100,
        approvalWorkflow: 'manager_then_hr',
        categoryWeights: [],
        grades: [],
        criteria: [],
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_eval_2',
      companyId,
      cycleId: 'demo_cyc_2026_h1',
      templateId: 'demo_tpl_senior_tech',
      frameworkId: 'demo_fw_enterprise',
      periodLabel: '2026 H1',
      cycleType: 'mid_year',
      employeeId: 'demo_talent_2',
      departmentId: 'demo_dept_eng',
      dueDate: '2026-06-30',
      status: 'approved',
      calculatedScore: 79,
      gradeLabel: 'Meets Expectations',
      approvedAt: '2026-06-27',
      snapshot: {
        employeeName: 'Tariq Al-Harbi',
        employeeNumber: 'TP-1002',
        departmentName: demoDepartments[0].name,
        positionTitle: demoPositions[0].title,
        templateTitle: 'Senior Tech',
        frameworkName: 'Enterprise',
        scaleMin: 0,
        scaleMax: 100,
        approvalWorkflow: 'manager_then_hr',
        categoryWeights: [],
        grades: [],
        criteria: [],
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_eval_3',
      companyId,
      cycleId: 'demo_cyc_2026_h1',
      templateId: 'demo_tpl_ops_lead',
      frameworkId: 'demo_fw_enterprise',
      periodLabel: '2026 H1',
      cycleType: 'mid_year',
      employeeId: 'demo_talent_3',
      departmentId: 'demo_dept_ops',
      dueDate: '2026-06-30',
      status: 'approved',
      calculatedScore: 88,
      gradeLabel: 'Exceeds Expectations',
      approvedAt: '2026-06-29',
      snapshot: {
        employeeName: 'Nadia Al-Qahtani',
        employeeNumber: 'TP-1003',
        departmentName: demoDepartments[1].name,
        positionTitle: demoPositions[1].title,
        templateTitle: 'Ops Lead',
        frameworkName: 'Enterprise',
        scaleMin: 0,
        scaleMax: 100,
        approvalWorkflow: 'manager_then_hr',
        categoryWeights: [],
        grades: [],
        criteria: [],
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_eval_4',
      companyId,
      cycleId: 'demo_cyc_2026_h1',
      templateId: 'demo_tpl_ops_spec',
      frameworkId: 'demo_fw_enterprise',
      periodLabel: '2026 H1',
      cycleType: 'mid_year',
      employeeId: 'demo_talent_4',
      departmentId: 'demo_dept_ops',
      dueDate: '2026-06-30',
      status: 'approved',
      calculatedScore: 61,
      gradeLabel: 'Developing',
      approvedAt: '2026-06-25',
      snapshot: {
        employeeName: 'Omar Haddad',
        employeeNumber: 'TP-1004',
        departmentName: demoDepartments[1].name,
        positionTitle: demoPositions[1].title,
        templateTitle: 'Ops Specialist',
        frameworkName: 'Enterprise',
        scaleMin: 0,
        scaleMax: 100,
        approvalWorkflow: 'manager_then_hr',
        categoryWeights: [],
        grades: [],
        criteria: [],
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoIdps: IndividualDevelopmentPlan[] = [
    {
      id: 'demo_idp_tariq',
      companyId,
      employeeId: 'demo_talent_2',
      departmentId: 'demo_dept_eng',
      positionId: 'demo_pos_vp_eng',
      positionTitle: demoPositions[0].title,
      title: locale === 'ar' ? 'مسار الجاهزية لقيادة المنصات' : 'Platform Architecture & Governance Readiness IDP',
      developmentObjectives: ['Obtain ISO 27001 Lead readiness', 'Lead 2 cross-department reliability drills'],
      identifiedSkillGaps: ['Security Governance', 'Strategic Planning'],
      desiredCompetencyLevel: 'Director Readiness',
      activities: [],
      targetCompletionDate: '2027-03-31',
      reviewDates: ['2026-09-30'],
      progressPercent: 72,
      successCriteria: 'Complete ISO 27001 certification and deliver executive architecture roadmap.',
      aiGenerated: true,
      approvalStatus: 'approved',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_idp_nadia',
      companyId,
      employeeId: 'demo_talent_3',
      departmentId: 'demo_dept_ops',
      positionId: 'demo_pos_lead_ops',
      positionTitle: demoPositions[1].title,
      title: locale === 'ar' ? 'تطوير القيادة التشغيلية المتقدمة' : 'Senior Operations Leadership Track',
      developmentObjectives: ['Complete multi-site Lean deployment'],
      identifiedSkillGaps: ['Enterprise Budgeting'],
      desiredCompetencyLevel: 'Senior Lead',
      activities: [],
      targetCompletionDate: '2026-12-31',
      reviewDates: ['2026-09-15'],
      progressPercent: 100,
      successCriteria: 'Verified operational rollout across 3 business units.',
      aiGenerated: false,
      approvalStatus: 'completed',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoEnrollments: TrainingEnrollment[] = [
    {
      id: 'demo_enr_t1',
      companyId,
      courseTitle: 'Enterprise Security Governance & ISO 27001',
      provider: 'TalentPulse Academy',
      category: 'Governance',
      deliveryMethod: 'certification',
      employeeId: 'demo_talent_1',
      departmentId: 'demo_dept_eng',
      assignedBy: 'demo',
      assignedByName: 'HR Director',
      dueDate: '2026-06-01',
      status: 'completed',
      progressPercent: 100,
      verificationStatus: 'verified',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_enr_t2',
      companyId,
      courseTitle: 'Strategic Architecture Leadership',
      provider: 'Executive Guild',
      category: 'Leadership',
      deliveryMethod: 'leadership',
      employeeId: 'demo_talent_2',
      departmentId: 'demo_dept_eng',
      assignedBy: 'demo',
      assignedByName: 'Layla Al-Mansoor',
      dueDate: '2026-11-30',
      status: 'completed',
      progressPercent: 100,
      verificationStatus: 'verified',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoAssessments: TalentAssessment[] = [
    {
      id: 'demo_ta_1',
      companyId,
      employeeId: 'demo_talent_1',
      departmentId: 'demo_dept_eng',
      positionId: 'demo_pos_vp_eng',
      jobFamily: 'Technology',
      jobLevel: 'director',
      employmentStatus: 'active',
      periodId: '2026_H1',
      periodLabel: '2026 H1',
      performanceScore: 92,
      performanceBand: 'high',
      performanceSourceEvalIds: ['demo_eval_1'],
      performanceEvidenceNotes: 'Approved H1 2026 evaluation (92%).',
      potentialScore: 90,
      potentialBand: 'high',
      potentialSignals: {
        learningAgility: 92,
        competencyGrowth: 91,
        responsibilityComplexity: 94,
        leadershipEvidence: 92,
        objectiveConsistency: 88,
        idpProgress: 90,
        additionalResponsibilities: 85,
      },
      potentialEvidenceCount: 7,
      potentialInsufficientReasons: [],
      computedBoxKey: 'high_perf_high_pot',
      finalBoxKey: 'high_perf_high_pot',
      promotionReadiness: 'ready_for_consideration',
      requiresAdditionalDevelopment: false,
      manualOverrideApplied: false,
      approvalStatus: 'hr_approved',
      hrApprovedByName: 'Chief People Officer',
      hrApprovedAt: '2026-07-05',
      evidenceSnapshot: {
        employeeName: 'Layla Al-Mansoor',
        employeeNameAr: 'ليلى المنصور',
        employeeNumber: 'TP-1001',
        departmentName: demoDepartments[0].name,
        positionTitle: demoPositions[0].title,
        approvedEvalCount: 1,
        latestApprovedEvalScore: 92,
        avgIdpProgress: 95,
        completedTasksCount: 12,
        verifiedTrainingCount: 2,
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_ta_2',
      companyId,
      employeeId: 'demo_talent_2',
      departmentId: 'demo_dept_eng',
      positionId: 'demo_pos_vp_eng',
      jobFamily: 'Technology',
      jobLevel: 'lead',
      employmentStatus: 'active',
      periodId: '2026_H1',
      periodLabel: '2026 H1',
      performanceScore: 79,
      performanceBand: 'medium',
      performanceSourceEvalIds: ['demo_eval_2'],
      performanceEvidenceNotes: 'Approved H1 2026 evaluation (79%).',
      potentialScore: 87,
      potentialBand: 'high',
      potentialSignals: {
        learningAgility: 91,
        competencyGrowth: 86,
        responsibilityComplexity: 84,
        leadershipEvidence: 88,
        objectiveConsistency: 82,
        idpProgress: 72,
        additionalResponsibilities: 92,
      },
      potentialEvidenceCount: 7,
      potentialInsufficientReasons: [],
      computedBoxKey: 'med_perf_high_pot',
      finalBoxKey: 'med_perf_high_pot',
      promotionReadiness: 'developing_readiness',
      requiresAdditionalDevelopment: true,
      manualOverrideApplied: false,
      approvalStatus: 'hr_approved',
      hrApprovedByName: 'Chief People Officer',
      hrApprovedAt: '2026-07-05',
      evidenceSnapshot: {
        employeeName: 'Tariq Al-Harbi',
        employeeNameAr: 'طارق الحربي',
        employeeNumber: 'TP-1002',
        departmentName: demoDepartments[0].name,
        positionTitle: demoPositions[0].title,
        approvedEvalCount: 1,
        latestApprovedEvalScore: 79,
        avgIdpProgress: 72,
        completedTasksCount: 9,
        verifiedTrainingCount: 1,
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_ta_3',
      companyId,
      employeeId: 'demo_talent_3',
      departmentId: 'demo_dept_ops',
      positionId: 'demo_pos_lead_ops',
      jobFamily: 'Operations',
      jobLevel: 'lead',
      employmentStatus: 'active',
      periodId: '2026_H1',
      periodLabel: '2026 H1',
      performanceScore: 88,
      performanceBand: 'high',
      performanceSourceEvalIds: ['demo_eval_3'],
      performanceEvidenceNotes: 'Approved H1 2026 evaluation (88%).',
      potentialScore: 78,
      potentialBand: 'medium',
      potentialSignals: {
        learningAgility: 82,
        competencyGrowth: 80,
        responsibilityComplexity: 78,
        leadershipEvidence: 74,
        objectiveConsistency: 86,
        idpProgress: 100,
        additionalResponsibilities: 72,
      },
      potentialEvidenceCount: 7,
      potentialInsufficientReasons: [],
      computedBoxKey: 'high_perf_med_pot',
      finalBoxKey: 'high_perf_med_pot',
      promotionReadiness: 'developing_readiness',
      requiresAdditionalDevelopment: false,
      manualOverrideApplied: false,
      approvalStatus: 'pending_hr_approval',
      evidenceSnapshot: {
        employeeName: 'Nadia Al-Qahtani',
        employeeNameAr: 'نادية القحطاني',
        employeeNumber: 'TP-1003',
        departmentName: demoDepartments[1].name,
        positionTitle: demoPositions[1].title,
        approvedEvalCount: 1,
        latestApprovedEvalScore: 88,
        avgIdpProgress: 100,
        completedTasksCount: 11,
        verifiedTrainingCount: 2,
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_ta_4',
      companyId,
      employeeId: 'demo_talent_4',
      departmentId: 'demo_dept_ops',
      positionId: 'demo_pos_lead_ops',
      jobFamily: 'Operations',
      jobLevel: 'specialist',
      employmentStatus: 'active',
      periodId: '2026_H1',
      periodLabel: '2026 H1',
      performanceScore: 61,
      performanceBand: 'developing',
      performanceSourceEvalIds: ['demo_eval_4'],
      performanceEvidenceNotes: 'Approved H1 2026 evaluation (61%).',
      potentialScore: 60,
      potentialBand: 'developing',
      potentialSignals: {
        learningAgility: 58,
        competencyGrowth: 55,
        responsibilityComplexity: 62,
        leadershipEvidence: null,
        objectiveConsistency: 65,
        idpProgress: null,
        additionalResponsibilities: null,
      },
      potentialEvidenceCount: 4,
      potentialInsufficientReasons: ['No Individual Development Plan (IDP) recorded'],
      computedBoxKey: 'dev_perf_dev_pot',
      finalBoxKey: 'dev_perf_dev_pot',
      promotionReadiness: 'not_ready',
      requiresAdditionalDevelopment: true,
      manualOverrideApplied: false,
      approvalStatus: 'hr_approved',
      hrApprovedByName: 'Chief People Officer',
      hrApprovedAt: '2026-07-05',
      evidenceSnapshot: {
        employeeName: 'Omar Haddad',
        employeeNameAr: 'عمر حداد',
        employeeNumber: 'TP-1004',
        departmentName: demoDepartments[1].name,
        positionTitle: demoPositions[1].title,
        approvedEvalCount: 1,
        latestApprovedEvalScore: 61,
        avgIdpProgress: null,
        completedTasksCount: 3,
        verifiedTrainingCount: 0,
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_ta_5',
      companyId,
      employeeId: 'demo_talent_5',
      departmentId: 'demo_dept_eng',
      positionId: 'demo_pos_vp_eng',
      jobFamily: 'Technology',
      jobLevel: 'senior',
      employmentStatus: 'active',
      periodId: '2026_H1',
      periodLabel: '2026 H1',
      performanceScore: null,
      performanceBand: 'insufficient_evidence',
      performanceSourceEvalIds: [],
      performanceEvidenceNotes: 'No approved historical performance evaluations yet (recent hire).',
      potentialScore: null,
      potentialBand: 'insufficient_evidence',
      potentialSignals: {
        learningAgility: null,
        competencyGrowth: 52,
        responsibilityComplexity: null,
        leadershipEvidence: null,
        objectiveConsistency: null,
        idpProgress: null,
        additionalResponsibilities: null,
      },
      potentialEvidenceCount: 1,
      potentialInsufficientReasons: [
        'No documented training or learning agility records',
        'No objective or task delivery history',
        'No Individual Development Plan (IDP) recorded',
      ],
      computedBoxKey: 'insufficient_evidence',
      finalBoxKey: 'insufficient_evidence',
      promotionReadiness: 'insufficient_evidence',
      requiresAdditionalDevelopment: true,
      manualOverrideApplied: false,
      approvalStatus: 'draft',
      evidenceSnapshot: {
        employeeName: 'Reem Al-Zahrani',
        employeeNameAr: 'ريم الزهراني',
        employeeNumber: 'TP-1005',
        departmentName: demoDepartments[0].name,
        positionTitle: demoPositions[0].title,
        approvedEvalCount: 0,
        latestApprovedEvalScore: null,
        avgIdpProgress: null,
        completedTasksCount: 0,
        verifiedTrainingCount: 0,
      },
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoSuccessionPlans: SuccessionPlan[] = [
    {
      id: 'demo_sp_1',
      companyId,
      positionId: 'demo_pos_vp_eng',
      positionTitle: demoPositions[0].title,
      positionTitleAr: demoPositions[0].titleAr,
      departmentId: 'demo_dept_eng',
      jobFamily: 'Technology',
      jobLevel: 'director',
      criticality: 'mission_critical',
      importanceScore: 95,
      vacancyImpactSummary: 'Direct oversight of core SaaS architecture, security posture, and engineering delivery.',
      incumbentEmployeeId: 'demo_talent_1',
      incumbentEmployeeName: 'Layla Al-Mansoor',
      coverageStatus: 'pipeline_in_progress',
      successors: [
        {
          candidateId: 'cand_1',
          employeeId: 'demo_talent_2',
          employeeName: 'Tariq Al-Harbi',
          employeeNameAr: 'طارق الحربي',
          currentPositionTitle: 'Principal Cloud Lead',
          departmentId: 'demo_dept_eng',
          readinessLevel: 'ready_1_2_years',
          missingCompetencies: ['Security Governance', 'Strategic Planning'],
          missingQualifications: ['ISO 27001 Lead'],
          linkedIdpIds: ['demo_idp_tariq'],
          assignedDevelopmentActivities: ['Complete ISO 27001 Governance track', 'Shadow quarterly architecture review board'],
          progressPercent: 72,
          progressNotes: 'Strong progress on reliability leadership; ISO module scheduled for Q4.',
          lastReviewedAt: '2026-07-02',
        },
        {
          candidateId: 'cand_2',
          employeeId: 'demo_talent_3',
          employeeName: 'Nadia Al-Qahtani',
          employeeNameAr: 'نادية القحطاني',
          currentPositionTitle: 'Operational Excellence Lead',
          departmentId: 'demo_dept_ops',
          readinessLevel: 'ready_3_5_years',
          missingCompetencies: ['Cloud Architecture', 'Security Governance'],
          missingQualifications: ['AWS Solutions Architect'],
          linkedIdpIds: ['demo_idp_nadia'],
          assignedDevelopmentActivities: ['Cross-functional digital transformation rotation'],
          progressPercent: 45,
          progressNotes: 'Cross-department leadership strength; requires deep technical cloud rotation.',
          lastReviewedAt: '2026-07-02',
        },
      ],
      advisoryNotice: 'Advisory succession plan — requires authorized HR & executive review; does not auto-appoint or promote.',
      lastReviewedByName: 'Chief People Officer',
      lastReviewedAt: '2026-07-02',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_sp_2',
      companyId,
      positionId: 'demo_pos_risk_mgr',
      positionTitle: demoPositions[2].title,
      positionTitleAr: demoPositions[2].titleAr,
      departmentId: 'demo_dept_fin',
      jobFamily: 'Finance',
      jobLevel: 'manager',
      criticality: 'mission_critical',
      importanceScore: 92,
      vacancyImpactSummary: 'Single-point regulatory and financial compliance ownership.',
      incumbentEmployeeId: 'demo_talent_6',
      incumbentEmployeeName: 'Sami Al-Dossary',
      coverageStatus: 'no_identified_successor',
      successors: [],
      advisoryNotice: 'Advisory succession plan — no internal successor identified yet; requires HR talent pipeline planning.',
      lastReviewedByName: 'Chief People Officer',
      lastReviewedAt: '2026-07-02',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const demoRetentionRecords: RetentionObservationRecord[] = [
    {
      id: 'demo_ret_eng_2025',
      companyId,
      periodLabel: '2025 H2',
      departmentId: 'demo_dept_eng',
      headcountStart: 14,
      headcountEnd: 14,
      voluntaryExits: 1,
      involuntaryExits: 0,
      retirements: 0,
      internalTransfersIn: 1,
      internalTransfersOut: 0,
      engagementSurveyScore: 81,
      documentedConcernThemes: ['On-call workload balance'],
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_ret_eng_2026',
      companyId,
      periodLabel: '2026 H1',
      departmentId: 'demo_dept_eng',
      headcountStart: 14,
      headcountEnd: 15,
      voluntaryExits: 1,
      involuntaryExits: 0,
      retirements: 0,
      internalTransfersIn: 2,
      internalTransfersOut: 0,
      engagementSurveyScore: 84,
      documentedConcernThemes: ['Career growth clarity for senior ICs'],
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_ret_ops_2025',
      companyId,
      periodLabel: '2025 H2',
      departmentId: 'demo_dept_ops',
      headcountStart: 20,
      headcountEnd: 19,
      voluntaryExits: 2,
      involuntaryExits: 1,
      retirements: 0,
      internalTransfersIn: 1,
      internalTransfersOut: 1,
      engagementSurveyScore: 73,
      documentedConcernThemes: ['Shift scheduling predictability', 'Supervisory coaching frequency'],
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'demo_ret_ops_2026',
      companyId,
      periodLabel: '2026 H1',
      departmentId: 'demo_dept_ops',
      headcountStart: 19,
      headcountEnd: 18,
      voluntaryExits: 3,
      involuntaryExits: 1,
      retirements: 0,
      internalTransfersIn: 0,
      internalTransfersOut: 1,
      engagementSurveyScore: 68,
      documentedConcernThemes: ['Shift scheduling predictability', 'Clearer progression milestones'],
      isDemo: true,
      createdBy: 'demo',
      createdAt: '',
      updatedAt: '',
    },
  ];

  return {
    demoEmployees,
    demoDepartments,
    demoPositions,
    demoEvaluations,
    demoIdps,
    demoEnrollments,
    demoAssessments,
    demoSuccessionPlans,
    demoRetentionRecords,
  };
}
