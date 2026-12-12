import type {
  Department,
  Employee,
  EmployeeEvaluation,
  EvaluationCategoryConfig,
  EvaluationEvidenceItem,
  EvaluationSnapshot,
  EvaluationStatus,
  EvaluationTemplateCriterion,
  ManagerAssessmentItem,
  PerformanceGradeBand,
  Position,
  ScoreCalculationResult,
} from '@/src/types/domain';

export const DEFAULT_EVALUATION_CATEGORIES: EvaluationCategoryConfig[] = [
  {
    key: 'objectives',
    name: 'Objectives and Tasks',
    nameAr: 'الأهداف والمهام',
    weight: 35,
    description: 'Completion and impact of assigned operational and strategic goals.',
  },
  {
    key: 'job_kpis',
    name: 'Job KPIs',
    nameAr: 'مؤشرات الأداء الوظيفية',
    weight: 25,
    description: 'Measurable role-specific Key Performance Indicators inherited from position definitions.',
  },
  {
    key: 'competencies',
    name: 'Competencies and Skills',
    nameAr: 'الجدارات والمهارات',
    weight: 20,
    description: 'Technical mastery, domain capabilities, and role competencies.',
  },
  {
    key: 'quality',
    name: 'Quality and Compliance',
    nameAr: 'الجودة والامتثال',
    weight: 10,
    description: 'Accuracy, safety, regulatory adherence, and process governance.',
  },
  {
    key: 'collaboration',
    name: 'Collaboration and Behavior',
    nameAr: 'التعاون والسلوك المهني',
    weight: 10,
    description: 'Teamwork, accountability, communication, and workplace conduct.',
  },
];

export const DEFAULT_PERFORMANCE_GRADES: PerformanceGradeBand[] = [
  {
    key: 'outstanding',
    label: 'Outstanding',
    labelAr: 'متميز',
    minScore: 90,
    maxScore: 100,
    color: '#168B74',
  },
  {
    key: 'exceeds',
    label: 'Exceeds Expectations',
    labelAr: 'يفوق التوقعات',
    minScore: 80,
    maxScore: 89,
    color: '#0D9488',
  },
  {
    key: 'meets',
    label: 'Meets Expectations',
    labelAr: 'يلبي التوقعات',
    minScore: 70,
    maxScore: 79,
    color: '#102B46',
  },
  {
    key: 'needs_improvement',
    label: 'Needs Improvement',
    labelAr: 'يحتاج إلى تطوير',
    minScore: 60,
    maxScore: 69,
    color: '#D97706',
  },
  {
    key: 'unsatisfactory',
    label: 'Unsatisfactory',
    labelAr: 'دون المستوى المطلوب',
    minScore: 0,
    maxScore: 59,
    color: '#DC2626',
  },
];

export function sumCategoryWeights(categories: Array<{ weight: number }>): number {
  return Number(
    categories.reduce((acc, c) => acc + (Number.isFinite(Number(c.weight)) ? Number(c.weight) : 0), 0).toFixed(2),
  );
}

export function validateFrameworkConfiguration(
  categories: EvaluationCategoryConfig[],
  scaleMin: number,
  scaleMax: number,
  grades: PerformanceGradeBand[],
): { valid: true } | { valid: false; reason: string } {
  if (!Number.isFinite(scaleMin) || !Number.isFinite(scaleMax) || scaleMin < 0 || scaleMin >= scaleMax) {
    return { valid: false, reason: 'Scoring scale minimum must be non-negative and lower than maximum.' };
  }
  if (categories.length === 0) {
    return { valid: false, reason: 'At least one evaluation category is required.' };
  }
  const seen = new Set<string>();
  for (const cat of categories) {
    const key = cat.key.trim();
    if (!key || !cat.name.trim()) {
      return { valid: false, reason: 'All evaluation categories must have a key and name.' };
    }
    if (seen.has(key)) {
      return { valid: false, reason: `Duplicate category key: ${key}` };
    }
    seen.add(key);
    if (!Number.isFinite(cat.weight) || cat.weight < 0 || cat.weight > 100) {
      return { valid: false, reason: `Invalid weight for category "${cat.name}".` };
    }
  }
  const total = sumCategoryWeights(categories);
  if (Math.abs(total - 100) > 0.01) {
    return { valid: false, reason: `Category weights must total exactly 100% (currently ${total}%).` };
  }

  if (grades.length < 2) {
    return { valid: false, reason: 'At least two performance grade bands are required.' };
  }
  const sorted = [...grades].sort((a, b) => a.minScore - b.minScore);
  for (let i = 0; i < sorted.length; i += 1) {
    const g = sorted[i];
    if (!g.label.trim()) {
      return { valid: false, reason: 'All grade bands must have a label.' };
    }
    if (g.minScore > g.maxScore || g.minScore < scaleMin || g.maxScore > scaleMax) {
      return { valid: false, reason: `Grade band "${g.label}" has bounds outside [${scaleMin}, ${scaleMax}].` };
    }
    if (i > 0 && g.minScore <= sorted[i - 1].maxScore) {
      return { valid: false, reason: `Grade band "${g.label}" overlaps with "${sorted[i - 1].label}".` };
    }
  }
  return { valid: true };
}

export function buildTemplateCriteriaFromPosition(
  position: Position,
  categoryKeys: string[],
): EvaluationTemplateCriterion[] {
  const criteria: EvaluationTemplateCriterion[] = [];
  const hasCat = (key: string) => categoryKeys.includes(key);
  const fallbackCat = categoryKeys[0] || 'objectives';

  // 1. Inherit Position-Specific Objectives from responsibilities
  const responsibilities = (position.responsibilities || []).slice(0, 3);
  if (responsibilities.length > 0) {
    const respWeight = Math.round(100 / responsibilities.length);
    responsibilities.forEach((resp, idx) => {
      criteria.push({
        id: `obj_${position.id}_${idx + 1}`,
        categoryKey: hasCat('objectives') ? 'objectives' : fallbackCat,
        title: resp.slice(0, 140),
        description: `Core responsibility for ${position.title}`,
        target: '100% execution against operational schedule',
        measurementMethod: 'Deliverable review & milestone sign-off',
        weight: idx === responsibilities.length - 1 ? 100 - respWeight * (responsibilities.length - 1) : respWeight,
        requiredEvidence: idx === 0,
        sourceType: 'custom',
      });
    });
  } else {
    criteria.push({
      id: `obj_${position.id}_1`,
      categoryKey: hasCat('objectives') ? 'objectives' : fallbackCat,
      title: `${position.title} Core Objectives Execution`,
      description: position.jobPurpose || `Execute primary goals assigned to ${position.title}`,
      target: '100% milestone attainment',
      measurementMethod: 'Quarterly objective review',
      weight: 100,
      requiredEvidence: true,
      sourceType: 'custom',
    });
  }

  // 2. Inherit Position-Specific KPIs (strictly from the selected position)
  const kpis = position.kpis || [];
  kpis.slice(0, 8).forEach((kpi, idx) => {
    criteria.push({
      id: `kpi_${position.id}_${idx + 1}`,
      categoryKey: hasCat('job_kpis') ? 'job_kpis' : fallbackCat,
      title: kpi.name,
      description: kpi.description,
      target: kpi.target ? `${kpi.target}${kpi.unit ? ` ${kpi.unit}` : ''}` : undefined,
      measurementMethod: kpi.measurementMethod,
      weight: Number(kpi.weight) > 0 ? Number(kpi.weight) : Math.round(100 / Math.max(1, kpis.length)),
      requiredEvidence: Boolean(kpi.evidence) || idx === 0,
      sourceType: 'position_kpi',
    });
  });

  // 3. Inherit Position-Specific Technical Competencies & Skills
  const techList = [
    ...(position.technicalCompetencies || []),
    ...(position.requiredSkills || []),
  ]
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .slice(0, 4);
  if (techList.length > 0) {
    const cw = Math.round(100 / techList.length);
    techList.forEach((comp, idx) => {
      criteria.push({
        id: `comp_${position.id}_${idx + 1}`,
        categoryKey: hasCat('competencies') ? 'competencies' : fallbackCat,
        title: comp.slice(0, 120),
        description: `Technical competency required for ${position.title} (${position.jobLevel})`,
        target: 'Consistent independent application',
        measurementMethod: 'Observed performance & work artifact review',
        weight: idx === techList.length - 1 ? 100 - cw * (techList.length - 1) : cw,
        requiredEvidence: false,
        sourceType: 'position_competency',
      });
    });
  }

  // 4. Quality & Compliance anchor
  if (hasCat('quality')) {
    criteria.push({
      id: `qual_${position.id}_1`,
      categoryKey: 'quality',
      title: `${position.jobFamily} Quality, Accuracy & Compliance Standards`,
      description: 'Adherence to organizational policies, quality controls, and documentation standards.',
      target: 'Zero critical compliance findings',
      measurementMethod: 'Audit & quality assurance logs',
      weight: 100,
      requiredEvidence: false,
      sourceType: 'framework_default',
    });
  }

  // 5. Behavioral Competencies & Collaboration
  const behavList = (position.behavioralCompetencies || []).slice(0, 2);
  if (hasCat('collaboration')) {
    if (behavList.length > 0) {
      const bw = Math.round(100 / behavList.length);
      behavList.forEach((beh, idx) => {
        criteria.push({
          id: `beh_${position.id}_${idx + 1}`,
          categoryKey: 'collaboration',
          title: beh.slice(0, 120),
          description: `Behavioral expectation for ${position.title}`,
          target: 'Positive stakeholder & team feedback',
          measurementMethod: 'Supervisor observation',
          weight: idx === behavList.length - 1 ? 100 - bw * (behavList.length - 1) : bw,
          requiredEvidence: false,
          sourceType: 'position_competency',
        });
      });
    } else {
      criteria.push({
        id: `beh_${position.id}_1`,
        categoryKey: 'collaboration',
        title: 'Cross-Team Collaboration & Professional Accountability',
        description: 'Communication, teamwork, and reliable ownership across reporting lines.',
        target: 'Consistent constructive collaboration',
        measurementMethod: 'Manager & peer observation',
        weight: 100,
        requiredEvidence: false,
        sourceType: 'framework_default',
      });
    }
  }

  return criteria;
}

/**
 * Pure scoring function. NEVER defaults missing criteria scores to 0.
 * Prevents calculation if any required score or required evidence is missing.
 */
export function calculateEvaluationScorePreview(
  snapshot: Pick<EvaluationSnapshot, 'scaleMin' | 'scaleMax' | 'categoryWeights' | 'grades' | 'criteria'>,
  managerItems: ManagerAssessmentItem[],
  evidenceItems: Array<Pick<EvaluationEvidenceItem, 'criterionId'>>,
): ScoreCalculationResult {
  const scaleMin = Number.isFinite(snapshot.scaleMin) ? snapshot.scaleMin : 0;
  const scaleMax = Number.isFinite(snapshot.scaleMax) ? snapshot.scaleMax : 100;
  const criteria = snapshot.criteria || [];
  const categoryWeights = snapshot.categoryWeights || [];
  const grades = snapshot.grades || [];

  const scoreMap = new Map<string, number>();
  for (const item of managerItems) {
    if (
      item.criterionId &&
      item.score !== null &&
      item.score !== undefined &&
      typeof item.score === 'number' &&
      Number.isFinite(item.score) &&
      item.score >= scaleMin &&
      item.score <= scaleMax
    ) {
      scoreMap.set(item.criterionId, item.score);
    }
  }

  const evidenceSet = new Set(evidenceItems.map((e) => e.criterionId));
  const missingCriteriaTitles: string[] = [];
  const missingEvidenceTitles: string[] = [];

  for (const c of criteria) {
    if (!scoreMap.has(c.id)) {
      missingCriteriaTitles.push(c.title);
    }
    if (c.requiredEvidence && !evidenceSet.has(c.id)) {
      missingEvidenceTitles.push(c.title);
    }
  }

  const categoryScores = categoryWeights.map((cat) => {
    const catCriteria = criteria.filter((c) => c.categoryKey === cat.categoryKey);
    if (cat.weight > 0 && catCriteria.length === 0) {
      missingCriteriaTitles.push(`${cat.categoryName} (no criteria assigned)`);
      return {
        categoryKey: cat.categoryKey,
        categoryName: cat.categoryName,
        categoryNameAr: cat.categoryNameAr,
        weight: cat.weight,
        score: null,
      };
    }
    const allScored = catCriteria.length > 0 && catCriteria.every((c) => scoreMap.has(c.id));
    if (!allScored) {
      return {
        categoryKey: cat.categoryKey,
        categoryName: cat.categoryName,
        categoryNameAr: cat.categoryNameAr,
        weight: cat.weight,
        score: null,
      };
    }
    const critWeightSum = catCriteria.reduce((acc, c) => acc + (c.weight > 0 ? c.weight : 1), 0);
    const catAvg =
      catCriteria.reduce((acc, c) => {
        const cw = c.weight > 0 ? c.weight : 1;
        return acc + (scoreMap.get(c.id) ?? 0) * cw;
      }, 0) / critWeightSum;

    return {
      categoryKey: cat.categoryKey,
      categoryName: cat.categoryName,
      categoryNameAr: cat.categoryNameAr,
      weight: cat.weight,
      score: Number(catAvg.toFixed(2)),
    };
  });

  if (missingCriteriaTitles.length > 0 || missingEvidenceTitles.length > 0 || criteria.length === 0) {
    return {
      canCalculate: false,
      calculatedScore: null,
      gradeLabel: null,
      gradeLabelAr: null,
      gradeColor: null,
      missingCriteriaTitles,
      missingEvidenceTitles,
      categoryScores,
    };
  }

  const totalCatWeight = categoryScores.reduce((acc, cs) => acc + (cs.score !== null ? cs.weight : 0), 0);
  if (Math.abs(totalCatWeight - 100) > 0.01) {
    return {
      canCalculate: false,
      calculatedScore: null,
      gradeLabel: null,
      gradeLabelAr: null,
      gradeColor: null,
      missingCriteriaTitles: [...missingCriteriaTitles, 'Category weights must total 100%'],
      missingEvidenceTitles,
      categoryScores,
    };
  }

  const weighted = categoryScores.reduce((acc, cs) => acc + ((cs.score ?? 0) * cs.weight) / 100, 0);
  const calculatedScore = Number(weighted.toFixed(2));
  const rounded = Math.round(calculatedScore);
  const matchedGrade =
    grades.find((g) => calculatedScore >= g.minScore && calculatedScore <= g.maxScore) ||
    grades.find((g) => rounded >= g.minScore && rounded <= g.maxScore) ||
    null;

  return {
    canCalculate: true,
    calculatedScore,
    gradeLabel: matchedGrade?.label || null,
    gradeLabelAr: matchedGrade?.labelAr || null,
    gradeColor: matchedGrade?.color || null,
    missingCriteriaTitles: [],
    missingEvidenceTitles: [],
    categoryScores,
  };
}

export function isEvaluationOverdue(ev: Pick<EmployeeEvaluation, 'status' | 'dueDate'>, todayIso?: string): boolean {
  if (ev.status === 'manager_submitted' || ev.status === 'approved' || ev.status === 'closed') {
    return false;
  }
  if (!ev.dueDate) return false;
  const today = todayIso || new Date().toISOString().slice(0, 10);
  return ev.dueDate < today;
}

export function getStatusToneClasses(status: EvaluationStatus): string {
  switch (status) {
    case 'approved':
    case 'closed':
      return 'bg-[#168B74]/10 text-[#168B74] border-[#168B74]/30';
    case 'manager_submitted':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'awaiting_manager':
      return 'bg-[#102B46]/10 text-[#102B46] border-[#102B46]/25';
    case 'returned_for_revision':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'in_progress':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function buildDemoEvaluations(
  companyId: string,
  departments: Department[],
  positions: Position[],
  employees: Employee[],
): EmployeeEvaluation[] {
  const deptFallback = departments[0];
  const deptSecond = departments[1] || deptFallback;
  const posFallback = positions[0];
  const posSecond = positions[1] || posFallback;

  const baseSnapshot = (
    empName: string,
    empNameAr: string,
    empNum: string,
    deptName: string,
    posTitle: string,
  ): EvaluationSnapshot => ({
    employeeName: empName,
    employeeNameAr: empNameAr,
    employeeNumber: empNum,
    departmentName: deptName,
    positionTitle: posTitle,
    templateTitle: `${posTitle} Standard Evaluation`,
    frameworkName: 'Enterprise Performance Framework (DEMO)',
    scaleMin: 0,
    scaleMax: 100,
    approvalWorkflow: 'manager_then_hr',
    categoryWeights: DEFAULT_EVALUATION_CATEGORIES.map((c) => ({
      categoryKey: c.key,
      categoryName: c.name,
      categoryNameAr: c.nameAr,
      weight: c.weight,
    })),
    grades: DEFAULT_PERFORMANCE_GRADES,
    criteria: [],
  });

  const demoRows: Array<{
    id: string;
    name: string;
    nameAr: string;
    empNum: string;
    dept: Department | undefined;
    pos: Position | undefined;
    manager: string;
    dueDate: string;
    status: EvaluationStatus;
    score: number | null;
    grade?: PerformanceGradeBand;
  }> = [
    {
      id: 'demo_eval_1',
      name: employees[0]?.fullName || 'Sara Al-Mansoor (DEMO)',
      nameAr: employees[0]?.fullNameAr || 'سارة المنصور (تجريبي)',
      empNum: employees[0]?.employeeNumber || 'TP-DEMO-101',
      dept: deptFallback,
      pos: posFallback,
      manager: 'Tariq Al-Harbi',
      dueDate: '2026-11-30',
      status: 'approved',
      score: 93.4,
      grade: DEFAULT_PERFORMANCE_GRADES[0],
    },
    {
      id: 'demo_eval_2',
      name: employees[1]?.fullName || 'Omar Al-Zahrani (DEMO)',
      nameAr: employees[1]?.fullNameAr || 'عمر الزهراني (تجريبي)',
      empNum: employees[1]?.employeeNumber || 'TP-DEMO-102',
      dept: deptSecond,
      pos: posSecond,
      manager: 'Noura Al-Qahtani',
      dueDate: '2026-12-20',
      status: 'manager_submitted',
      score: 84.8,
      grade: DEFAULT_PERFORMANCE_GRADES[1],
    },
    {
      id: 'demo_eval_3',
      name: employees[2]?.fullName || 'Lina Haddad (DEMO)',
      nameAr: employees[2]?.fullNameAr || 'لينا حداد (تجريبي)',
      empNum: employees[2]?.employeeNumber || 'TP-DEMO-103',
      dept: deptFallback,
      pos: posFallback,
      manager: 'Tariq Al-Harbi',
      dueDate: '2026-12-28',
      status: 'awaiting_manager',
      score: null,
    },
    {
      id: 'demo_eval_4',
      name: 'Karim Nassar (DEMO)',
      nameAr: 'كريم نصار (تجريبي)',
      empNum: 'TP-DEMO-104',
      dept: deptSecond,
      pos: posSecond,
      manager: 'Noura Al-Qahtani',
      dueDate: '2026-11-15',
      status: 'returned_for_revision',
      score: null,
    },
    {
      id: 'demo_eval_5',
      name: 'Reem Al-Dosari (DEMO)',
      nameAr: 'ريم الدوسري (تجريبي)',
      empNum: 'TP-DEMO-105',
      dept: deptFallback,
      pos: posFallback,
      manager: 'Tariq Al-Harbi',
      dueDate: '2026-12-29',
      status: 'in_progress',
      score: null,
    },
    {
      id: 'demo_eval_6',
      name: 'Faisal Al-Otaibi (DEMO)',
      nameAr: 'فيصل العتيبي (تجريبي)',
      empNum: 'TP-DEMO-106',
      dept: deptSecond,
      pos: posSecond,
      manager: 'Noura Al-Qahtani',
      dueDate: '2026-11-05',
      status: 'not_started',
      score: null,
    },
    {
      id: 'demo_eval_7',
      name: 'Huda Al-Shehri (DEMO)',
      nameAr: 'هدى الشهري (تجريبي)',
      empNum: 'TP-DEMO-107',
      dept: deptFallback,
      pos: posFallback,
      manager: 'Tariq Al-Harbi',
      dueDate: '2026-11-28',
      status: 'approved',
      score: 76.2,
      grade: DEFAULT_PERFORMANCE_GRADES[2],
    },
  ];

  return demoRows.map((row) => ({
    id: row.id,
    companyId,
    cycleId: 'demo_cycle_q4',
    periodLabel: 'Q4 2026',
    cycleType: 'quarterly',
    employeeId: row.id,
    evaluatorName: row.manager,
    departmentId: row.dept?.id || 'demo_dept',
    positionId: row.pos?.id || 'demo_pos',
    branchId: row.dept?.branchId || '',
    templateId: 'demo_tpl',
    frameworkId: 'demo_fw',
    dueDate: row.dueDate,
    status: row.status,
    snapshot: baseSnapshot(
      row.name,
      row.nameAr,
      row.empNum,
      row.dept?.name || 'Operations (DEMO)',
      row.pos?.title || 'Operations Specialist (DEMO)',
    ),
    calculatedScore: row.score,
    gradeLabel: row.grade?.label,
    gradeLabelAr: row.grade?.labelAr,
    gradeColor: row.grade?.color,
    isDemo: true,
    createdBy: 'demo',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}
