import type {
  Department,
  Employee,
  EmployeeEvaluation,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  LearningAnalyticsMetrics,
  Locale,
  ObjectiveTask,
  Position,
  SkillGapCategory,
  SkillsGapAnalysis,
  TrainingCatalogCourse,
  TrainingEffectivenessComparison,
  TrainingEnrollment,
} from '@/src/types/domain';

function toIsoDate(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value.slice(0, 10);
  if (typeof value === 'object' && value !== null) {
    const maybe = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === 'function') {
      return maybe.toDate().toISOString().slice(0, 10);
    }
    if (typeof maybe.seconds === 'number') {
      return new Date(maybe.seconds * 1000).toISOString().slice(0, 10);
    }
  }
  return '';
}

function round1(value: number): number {
  return Number(value.toFixed(1));
}

export function computeTrainingEffectiveness(params: {
  enrollments: TrainingEnrollment[];
  evaluations: EmployeeEvaluation[];
  kpis: KpiMeasurementRecord[];
  tasks: ObjectiveTask[];
  idps: IndividualDevelopmentPlan[];
  employees: Employee[];
  departments: Department[];
  locale: Locale;
}): TrainingEffectivenessComparison[] {
  const { enrollments, evaluations, kpis, tasks, idps, employees, departments, locale } = params;

  const empMap = new Map<string, Employee>();
  employees.forEach((e) => empMap.set(e.id, e));
  const deptMap = new Map<string, Department>();
  departments.forEach((d) => deptMap.set(d.id, d));
  const idpMap = new Map<string, IndividualDevelopmentPlan>();
  idps.forEach((p) => idpMap.set(p.id, p));

  const causationDisclaimer =
    locale === 'ar'
      ? 'ملاحظة منهجية: تُظهر هذه المقارنة الارتباط الزمني بين فترة ما قبل التدريب وما بعده ولا تُثبت وحدها علاقة سببية مباشرة دون مراجعة المدير والسياق التشغيلي.'
      : 'Methodological Note: This comparison reflects observed before-vs-after correlation and does not independently establish causation without manager and operational review.';

  const completed = enrollments.filter((e) => e.status === 'completed' && (e.completedAt || e.updatedAt));

  return completed.map((enroll) => {
    const completedDate = toIsoDate(enroll.completedAt) || toIsoDate(enroll.updatedAt) || '2026-01-01';
    const startBoundary = toIsoDate(enroll.startedAt) || toIsoDate(enroll.acknowledgedAt) || completedDate;

    const emp = empMap.get(enroll.employeeId);
    const dept = deptMap.get(enroll.departmentId);
    const employeeName = emp ? (locale === 'ar' && emp.fullNameAr ? emp.fullNameAr : emp.fullName) : enroll.employeeId;
    const departmentName = dept ? (locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name) : enroll.departmentId;

    // 1. KPI comparison (only valid, scored KPIs)
    const empKpis = kpis.filter(
      (k) =>
        k.employeeId === enroll.employeeId &&
        k.calculationValid === true &&
        k.status !== 'invalid' &&
        typeof k.achievementPercent === 'number' &&
        Number.isFinite(k.achievementPercent),
    );
    const preKpis = empKpis.filter((k) => {
      const d = (k.periodEndDate || k.lastUpdatedDate || '').slice(0, 10);
      return Boolean(d) && d <= completedDate && (startBoundary === completedDate || d <= startBoundary);
    });
    const postKpis = empKpis.filter((k) => {
      const d = (k.periodEndDate || k.lastUpdatedDate || '').slice(0, 10);
      return Boolean(d) && d > completedDate;
    });

    const preKpiAvg =
      preKpis.length > 0
        ? round1(preKpis.reduce((sum, k) => sum + Number(k.achievementPercent), 0) / preKpis.length)
        : null;
    const postKpiAvg =
      postKpis.length > 0
        ? round1(postKpis.reduce((sum, k) => sum + Number(k.achievementPercent), 0) / postKpis.length)
        : null;
    const kpiDelta = preKpiAvg !== null && postKpiAvg !== null ? round1(postKpiAvg - preKpiAvg) : null;

    // 2. Task completion comparison
    const empTasks = tasks.filter((t) => t.employeeId === enroll.employeeId && t.status !== 'cancelled');
    const preTasks = empTasks.filter((t) => {
      const d = (t.completedAt || t.dueDate || t.startDate || '').slice(0, 10);
      return Boolean(d) && d <= completedDate;
    });
    const postTasks = empTasks.filter((t) => {
      const d = (t.completedAt || t.dueDate || t.startDate || '').slice(0, 10);
      return Boolean(d) && d > completedDate;
    });

    const preTaskCompletionRate =
      preTasks.length > 0
        ? round1((preTasks.filter((t) => t.status === 'completed').length / preTasks.length) * 100)
        : null;
    const postTaskCompletionRate =
      postTasks.length > 0
        ? round1((postTasks.filter((t) => t.status === 'completed').length / postTasks.length) * 100)
        : null;
    const taskDelta =
      preTaskCompletionRate !== null && postTaskCompletionRate !== null
        ? round1(postTaskCompletionRate - preTaskCompletionRate)
        : null;

    // 3. Evaluation scores comparison
    const empEvals = evaluations
      .filter((ev) => ev.employeeId === enroll.employeeId && typeof ev.calculatedScore === 'number')
      .map((ev) => ({
        score: Number(ev.calculatedScore),
        date: (ev.approvedAt || ev.managerSubmittedAt || ev.dueDate || '').slice(0, 10),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const preEvals = empEvals.filter((e) => e.date && e.date <= completedDate);
    const postEvals = empEvals.filter((e) => e.date && e.date > completedDate);
    const preEvaluationScore = preEvals.length > 0 ? round1(preEvals[preEvals.length - 1].score) : null;
    const postEvaluationScore = postEvals.length > 0 ? round1(postEvals[postEvals.length - 1].score) : null;
    const evaluationDelta =
      preEvaluationScore !== null && postEvaluationScore !== null
        ? round1(postEvaluationScore - preEvaluationScore)
        : null;

    const pairsCount = [kpiDelta, taskDelta, evaluationDelta].filter((d) => d !== null).length;
    const evidenceAdequacy: TrainingEffectivenessComparison['evidenceAdequacy'] =
      pairsCount >= 2 ? 'sufficient_comparison' : pairsCount === 1 ? 'partial_evidence' : 'insufficient_baseline';

    const relatedIdp = enroll.idpId ? idpMap.get(enroll.idpId) : undefined;
    const relatedIdpProgress = relatedIdp ? relatedIdp.progressPercent : null;

    let assessmentConclusion = '';
    if (evidenceAdequacy === 'insufficient_baseline') {
      assessmentConclusion =
        locale === 'ar'
          ? 'بيانات القياس قبل التدريب أو بعده غير مكتملة حالياً؛ أضف قياسات مؤشرات أو تقييمات لاحقة لاستكمال المقارنة.'
          : 'Pre- and/or post-training measurement pairs are not yet sufficient; record post-training KPIs, tasks, or evaluations.';
    } else {
      const positiveSignals = [kpiDelta, taskDelta, evaluationDelta].filter((d) => d !== null && d > 0).length;
      const negativeSignals = [kpiDelta, taskDelta, evaluationDelta].filter((d) => d !== null && d < 0).length;
      if (positiveSignals > 0 && negativeSignals === 0) {
        assessmentConclusion =
          locale === 'ar'
            ? 'تحسن ملحوظ متزامن في مؤشرات الأداء بعد إتمام التدريب (ارتباط إيجابي يتطلب تحقق المدير).'
            : 'Positive post-training performance shift observed across measured indicators (correlational signal subject to manager verification).';
      } else if (negativeSignals > 0 && positiveSignals === 0) {
        assessmentConclusion =
          locale === 'ar'
            ? 'انخفضت المؤشرات المقاسة بعد التدريب؛ يُنصح بمراجعة تطبيق المهارات في بيئة العمل خلال جلسة المتابعة.'
            : 'Measured post-training indicators declined; review workplace skill application and coaching barriers during check-in.';
      } else {
        assessmentConclusion =
          locale === 'ar'
            ? 'نتائج متباينة أو مستقرة عبر المؤشرات المقاسة مقارنة بفترة الأساس.'
            : 'Mixed or steady indicator movement observed relative to the pre-training baseline.';
      }
    }

    return {
      enrollmentId: enroll.id,
      courseTitle: enroll.courseTitle,
      courseTitleAr: enroll.courseTitleAr,
      category: enroll.category,
      deliveryMethod: enroll.deliveryMethod,
      employeeId: enroll.employeeId,
      employeeName,
      departmentId: enroll.departmentId,
      departmentName,
      completedDate,
      baselinePeriodLabel: `<= ${completedDate}`,
      postPeriodLabel: `> ${completedDate}`,
      preKpiAvg,
      postKpiAvg,
      kpiDelta,
      preTaskCompletionRate,
      postTaskCompletionRate,
      taskDelta,
      preEvaluationScore,
      postEvaluationScore,
      evaluationDelta,
      certificationAttained: enroll.verificationStatus === 'verified',
      relatedIdpProgress,
      evidenceAdequacy,
      assessmentConclusion,
      causationDisclaimer,
    };
  });
}

export function computeLearningAnalyticsMetrics(params: {
  employees: Employee[];
  departments: Department[];
  positions: Position[];
  skillsGaps: SkillsGapAnalysis[];
  idps: IndividualDevelopmentPlan[];
  catalogCourses: TrainingCatalogCourse[];
  enrollments: TrainingEnrollment[];
  effectiveness: TrainingEffectivenessComparison[];
  locale: Locale;
  filters?: {
    departmentId?: string;
    branchId?: string;
    jobFamily?: string;
    positionId?: string;
    fromDate?: string;
    toDate?: string;
  };
}): LearningAnalyticsMetrics {
  const {
    employees,
    departments,
    positions,
    skillsGaps,
    idps,
    catalogCourses,
    enrollments,
    effectiveness,
    locale,
    filters,
  } = params;

  const posMap = new Map<string, Position>();
  positions.forEach((p) => posMap.set(p.id, p));
  const deptMap = new Map<string, Department>();
  departments.forEach((d) => deptMap.set(d.id, d));

  const scopedEmployees = employees.filter((e) => {
    if (filters?.departmentId && filters.departmentId !== 'all' && e.departmentId !== filters.departmentId) {
      return false;
    }
    if (filters?.branchId && filters.branchId !== 'all' && e.branchId !== filters.branchId) {
      return false;
    }
    if (filters?.positionId && filters.positionId !== 'all' && e.positionId !== filters.positionId) {
      return false;
    }
    if (filters?.jobFamily && filters.jobFamily !== 'all') {
      const pos = e.positionId ? posMap.get(e.positionId) : undefined;
      if (!pos || pos.jobFamily !== filters.jobFamily) return false;
    }
    return true;
  });

  const scopedEmpSet = new Set(scopedEmployees.map((e) => e.id));

  const inDateRange = (dateStr: string) => {
    if (!dateStr) return true;
    if (filters?.fromDate && dateStr < filters.fromDate) return false;
    if (filters?.toDate && dateStr > filters.toDate) return false;
    return true;
  };

  const scopedEnrollments = enrollments.filter((en) => {
    if (!scopedEmpSet.has(en.employeeId)) return false;
    const refDate = toIsoDate(en.completedAt) || toIsoDate(en.dueDate) || toIsoDate(en.createdAt);
    return inDateRange(refDate);
  });

  const scopedIdps = idps.filter((p) => scopedEmpSet.has(p.employeeId));
  const scopedGaps = skillsGaps.filter((g) => scopedEmpSet.has(g.employeeId));
  const scopedEffectiveness = effectiveness.filter(
    (c) => scopedEmpSet.has(c.employeeId) && inDateRange(c.completedDate),
  );

  const participatingSet = new Set(
    scopedEnrollments.filter((e) => e.status !== 'cancelled').map((e) => e.employeeId),
  );
  const completedEnrollments = scopedEnrollments.filter((e) => e.status === 'completed');
  const activeOrCompleted = scopedEnrollments.filter((e) => e.status !== 'cancelled');

  const verifiedCertificates = completedEnrollments.filter(
    (e) => e.verificationStatus === 'verified',
  ).length;

  let confirmedGapCount = 0;
  let insufficientEvidenceCount = 0;
  let meetingRequirementsCount = 0;
  const skillGapCounts = new Map<string, { count: number; category: SkillGapCategory }>();

  for (const analysis of scopedGaps) {
    for (const f of analysis.findings || []) {
      if (f.gapStatus === 'confirmed_gap') {
        confirmedGapCount += 1;
        const key = f.skillOrCompetency.trim();
        if (key) {
          const prev = skillGapCounts.get(key);
          skillGapCounts.set(key, {
            count: (prev?.count || 0) + 1,
            category: f.category,
          });
        }
      } else if (f.gapStatus === 'insufficient_evidence') {
        insufficientEvidenceCount += 1;
      } else if (f.gapStatus === 'meeting_requirements') {
        meetingRequirementsCount += 1;
      }
    }
  }

  const totalTrainingCost = scopedEnrollments.reduce(
    (sum, e) => sum + (typeof e.costAmount === 'number' && Number.isFinite(e.costAmount) ? e.costAmount : 0),
    0,
  );

  const kpiDeltas = scopedEffectiveness.map((c) => c.kpiDelta).filter((d): d is number => d !== null);
  const taskDeltas = scopedEffectiveness.map((c) => c.taskDelta).filter((d): d is number => d !== null);
  const evalDeltas = scopedEffectiveness
    .map((c) => c.evaluationDelta)
    .filter((d): d is number => d !== null);

  const departmentIds = new Set<string>();
  scopedEmployees.forEach((e) => e.departmentId && departmentIds.add(e.departmentId));
  scopedEnrollments.forEach((e) => e.departmentId && departmentIds.add(e.departmentId));

  const departmentNeeds = Array.from(departmentIds).map((deptId) => {
    const dept = deptMap.get(deptId);
    const departmentName = dept ? (locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name) : deptId;
    const deptGaps = scopedGaps.filter((g) => g.departmentId === deptId);
    const deptEnroll = scopedEnrollments.filter((e) => e.departmentId === deptId);
    const deptIdps = scopedIdps.filter((p) => p.departmentId === deptId);

    let confirmedGaps = 0;
    let insufficientEvidence = 0;
    const topicCounts = new Map<string, number>();

    deptGaps.forEach((g) => {
      (g.findings || []).forEach((f) => {
        if (f.gapStatus === 'confirmed_gap') {
          confirmedGaps += 1;
          topicCounts.set(f.skillOrCompetency, (topicCounts.get(f.skillOrCompetency) || 0) + 1);
        } else if (f.gapStatus === 'insufficient_evidence') {
          insufficientEvidence += 1;
        }
      });
    });

    const topGapTopics = Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([topic]) => topic);

    return {
      departmentId: deptId,
      departmentName,
      confirmedGaps,
      insufficientEvidence,
      enrollments: deptEnroll.length,
      completedEnrollments: deptEnroll.filter((e) => e.status === 'completed').length,
      avgIdpProgress:
        deptIdps.length > 0
          ? round1(deptIdps.reduce((s, p) => s + p.progressPercent, 0) / deptIdps.length)
          : 0,
      topGapTopics,
    };
  });

  const topSkillGaps = Array.from(skillGapCounts.entries())
    .map(([skill, meta]) => ({ skill, count: meta.count, category: meta.category }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const monthBuckets = new Map<string, { pre: number[]; post: number[]; completions: number }>();
  scopedEffectiveness.forEach((c) => {
    const monthKey = c.completedDate.slice(0, 7) || '2026-01';
    const bucket = monthBuckets.get(monthKey) || { pre: [], post: [], completions: 0 };
    bucket.completions += 1;
    if (c.preKpiAvg !== null) bucket.pre.push(c.preKpiAvg);
    if (c.postKpiAvg !== null) bucket.post.push(c.postKpiAvg);
    monthBuckets.set(monthKey, bucket);
  });

  const effectivenessSeries = Array.from(monthBuckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([label, b]) => ({
      label,
      preAvg: b.pre.length > 0 ? round1(b.pre.reduce((s, v) => s + v, 0) / b.pre.length) : null,
      postAvg: b.post.length > 0 ? round1(b.post.reduce((s, v) => s + v, 0) / b.post.length) : null,
      completions: b.completions,
    }));

  return {
    totalEmployeesInScope: scopedEmployees.length,
    participatingEmployees: participatingSet.size,
    participationRate:
      scopedEmployees.length > 0
        ? round1((participatingSet.size / scopedEmployees.length) * 100)
        : 0,
    totalEnrollments: activeOrCompleted.length,
    completedEnrollments: completedEnrollments.length,
    completionRate:
      activeOrCompleted.length > 0
        ? round1((completedEnrollments.length / activeOrCompleted.length) * 100)
        : 0,
    verifiedCertificates,
    certificationCoverageRate:
      completedEnrollments.length > 0
        ? round1((verifiedCertificates / completedEnrollments.length) * 100)
        : 0,
    totalCatalogCourses: catalogCourses.length,
    activeCatalogCourses: catalogCourses.filter((c) => c.status === 'active').length,
    totalIdps: scopedIdps.length,
    approvedOrCompletedIdps: scopedIdps.filter(
      (p) => p.approvalStatus === 'approved' || p.approvalStatus === 'completed',
    ).length,
    avgIdpProgress:
      scopedIdps.length > 0
        ? round1(scopedIdps.reduce((s, p) => s + p.progressPercent, 0) / scopedIdps.length)
        : 0,
    confirmedGapCount,
    insufficientEvidenceCount,
    meetingRequirementsCount,
    totalTrainingCost: round1(totalTrainingCost),
    avgKpiDeltaPostTraining:
      kpiDeltas.length > 0 ? round1(kpiDeltas.reduce((s, v) => s + v, 0) / kpiDeltas.length) : null,
    avgTaskDeltaPostTraining:
      taskDeltas.length > 0 ? round1(taskDeltas.reduce((s, v) => s + v, 0) / taskDeltas.length) : null,
    avgEvaluationDeltaPostTraining:
      evalDeltas.length > 0 ? round1(evalDeltas.reduce((s, v) => s + v, 0) / evalDeltas.length) : null,
    departmentNeeds,
    topSkillGaps,
    effectivenessSeries,
  };
}

export function buildDemoLearningData(params: {
  companyId: string;
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  locale: Locale;
}): {
  catalogCourses: TrainingCatalogCourse[];
  skillsGaps: SkillsGapAnalysis[];
  idps: IndividualDevelopmentPlan[];
  enrollments: TrainingEnrollment[];
  demoEmployees: Employee[];
  demoKpis: KpiMeasurementRecord[];
  demoTasks: ObjectiveTask[];
  demoEvaluations: EmployeeEvaluation[];
} {
  const { companyId, departments, positions, employees, locale } = params;
  const isAr = locale === 'ar';

  const fallbackDeptId = departments[0]?.id || 'demo_dept_ops';
  const secondDeptId = departments[1]?.id || fallbackDeptId;

  const demoEmployees: Employee[] =
    employees.length >= 2
      ? employees
      : [
          ...employees,
          {
            id: 'demo_emp_1',
            companyId,
            employeeNumber: 'DEMO-101',
            fullName: 'Layla Al-Harbi',
            fullNameAr: 'ليلى الحربي',
            status: 'active',
            departmentId: fallbackDeptId,
            positionId: positions[0]?.id,
            skills: ['Clinical Documentation', 'Patient Triage', 'Quality Auditing'],
            certifications: ['BLS Provider'],
            createdBy: 'demo',
            createdAt: '2026-01-01',
            updatedAt: '2026-06-01',
          },
          {
            id: 'demo_emp_2',
            companyId,
            employeeNumber: 'DEMO-102',
            fullName: 'Tariq Al-Mansoor',
            fullNameAr: 'طارق المنصور',
            status: 'active',
            departmentId: secondDeptId,
            positionId: positions[1]?.id || positions[0]?.id,
            skills: ['Operations Planning', 'Team Coordination', 'Safety Compliance'],
            certifications: ['ISO 9001 Internal Auditor'],
            createdBy: 'demo',
            createdAt: '2026-01-01',
            updatedAt: '2026-06-01',
          },
        ];

  const emp1 = demoEmployees[0];
  const emp2 = demoEmployees[1] || demoEmployees[0];

  const catalogCourses: TrainingCatalogCourse[] = [
    {
      id: 'demo_course_1',
      companyId,
      title: 'Root Cause Analysis & Quality Assurance',
      titleAr: 'تحليل الأسباب الجذرية وضمان الجودة',
      provider: 'TalentPulse Enterprise Academy',
      category: 'Quality & Compliance',
      deliveryMethod: 'technical_training',
      description:
        'Applied workshop covering incident RCA, KPI variance analysis, and corrective action verification.',
      descriptionAr:
        'ورشة تطبيقية لتحليل الأسباب الجذرية وانحرافات مؤشرات الأداء والتحقق من الإجراءات التصحيحية.',
      skillsAddressed: ['Root Cause Analysis', 'Quality Auditing', 'KPI Tracking'],
      learningObjectives: [
        'Conduct structured 5-Why and Fishbone investigations',
        'Design measurable corrective action follow-ups',
      ],
      durationHours: 16,
      durationLabel: isAr ? '16 ساعة (4 جلسات)' : '16 Hours (4 Sessions)',
      costAmount: 450,
      costCurrency: 'USD',
      certificationAvailable: true,
      targetJobFamilies: ['Operations', 'Healthcare', 'Quality'],
      prerequisites: ['Basic Process Documentation'],
      status: 'active',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-01-10',
      updatedAt: '2026-01-10',
    },
    {
      id: 'demo_course_2',
      companyId,
      title: 'First-Time Manager Coaching & Feedback',
      titleAr: 'التوجيه والتغذية الراجعة للمديرين الجدد',
      provider: 'Internal Leadership Guild',
      category: 'Leadership Development',
      deliveryMethod: 'leadership',
      description:
        'Practical coaching framework, structured 1-on-1 check-ins, and fair performance calibration.',
      descriptionAr:
        'إطار عملي للتوجيه الفردي وإدارة جلسات المتابعة الدورية ومعايرة الأداء بعدالة.',
      skillsAddressed: ['Coaching & Feedback', 'Delegation', 'Conflict Resolution'],
      learningObjectives: [
        'Run structured performance check-ins',
        'Translate competency gaps into actionable IDPs',
      ],
      durationHours: 12,
      durationLabel: isAr ? '12 ساعة' : '12 Hours',
      costAmount: 0,
      costCurrency: 'USD',
      certificationAvailable: false,
      targetJobFamilies: ['Management', 'Supervision'],
      prerequisites: [],
      status: 'active',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-01-12',
      updatedAt: '2026-01-12',
    },
    {
      id: 'demo_course_3',
      companyId,
      title: 'Applied Workforce Data & Excel Analytics',
      titleAr: 'تحليل بيانات القوى العاملة والإحصاء التطبيقي',
      provider: 'Enterprise Digital Institute',
      category: 'Technical & Data',
      deliveryMethod: 'online_course',
      description:
        'Self-paced analytical reporting course for tracking KPI trends and audit readiness.',
      descriptionAr:
        'برنامج ذاتي التعلّم لتتبع اتجاهات مؤشرات الأداء وإعداد التقارير التحليلية.',
      skillsAddressed: ['Data Analysis', 'KPI Reporting', 'Spreadsheet Modeling'],
      learningObjectives: ['Build executive KPI scorecards', 'Spot baseline vs. post-intervention shifts'],
      durationHours: 10,
      durationLabel: isAr ? '10 ساعات إلكترونية' : '10 Hours Self-Paced',
      costAmount: 290,
      costCurrency: 'USD',
      certificationAvailable: true,
      targetJobFamilies: ['Analytics', 'HR', 'Finance'],
      prerequisites: [],
      status: 'active',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-01-15',
      updatedAt: '2026-01-15',
    },
  ];

  const skillsGaps: SkillsGapAnalysis[] = [
    {
      id: 'demo_gap_1',
      companyId,
      employeeId: emp1.id,
      linkedEmployeeUserId: emp1.linkedUserId,
      departmentId: emp1.departmentId,
      positionId: emp1.positionId,
      positionTitle: positions.find((p) => p.id === emp1.positionId)?.title || 'Senior Specialist',
      demonstratedSkills: ['Process Compliance', 'Core Operational Delivery'],
      improvementSkills: ['Root Cause Analysis', 'Cross-Unit Stakeholder Alignment'],
      missingCompetencies: ['Structured Incident RCA Certification'],
      strengths: ['Consistent adherence to safety checklists', 'High on-time task discipline'],
      developmentPriorities: [
        'Complete structured Root Cause Analysis certification',
        'Shadow senior quality lead on two quarterly audits',
      ],
      findings: [
        {
          skillOrCompetency: 'Root Cause Analysis',
          category: 'technical',
          gapStatus: 'confirmed_gap',
          currentLevel: isAr ? 'مبتدئ (64% في مؤشر الجودة)' : 'Foundational (64% baseline KPI)',
          targetLevel: isAr ? 'متقدم (90%+)' : 'Advanced (90%+)',
          priority: 'high',
          explanation: isAr
            ? 'أظهرت مراجعة الربع الأول تأخر إغلاق تحليلات الأسباب الجذرية عن المستهدف.'
            : 'Q1 KPI baseline showed delayed closure of root-cause investigations relative to target.',
          supportingEvidence: ['Q1 KPI: RCA Closure Rate 64% vs 90% target', 'Manager check-in note'],
        },
        {
          skillOrCompetency: 'Executive Stakeholder Briefing',
          category: 'leadership',
          gapStatus: 'insufficient_evidence',
          currentLevel: isAr ? 'لا توجد قياسات موثقة' : 'Not yet assessed',
          targetLevel: isAr ? 'متقن' : 'Proficient',
          priority: 'medium',
          explanation: isAr
            ? 'لا توجد تقييمات أو مهام مسجلة تقيس هذه الجدارة حتى الآن؛ لا يُصنّف كنقص مؤكد.'
            : 'No evaluation criteria or tasks currently measure this competency; classified as insufficient evidence rather than a confirmed deficit.',
          supportingEvidence: ['No executive briefing rubric record found in Q1 evaluation'],
        },
        {
          skillOrCompetency: 'Safety Compliance Standards',
          category: 'certification',
          gapStatus: 'meeting_requirements',
          currentLevel: isAr ? 'متقن (96%)' : 'Proficient (96%)',
          targetLevel: isAr ? '90%' : '90%',
          priority: 'low',
          explanation: isAr
            ? 'حقق الموظف نسبة امتثال تفوق المستهدف مع شهادة سارية.'
            : 'Verified compliance metrics exceed role threshold with active credential on file.',
          supportingEvidence: ['Compliance Audit Task: 100% completed', 'Active certification on profile'],
        },
      ],
      insufficientEvidenceNotes: isAr
        ? 'تم فصل المهارات غير المقاسة بوضوح كـ "أدلة غير كافية" لمنع افتراض الفجوات.'
        : 'Unassessed competencies are isolated under Insufficient Evidence so missing records never penalize the employee.',
      summaryExplanation: isAr
        ? 'تحليل تجريبي يوضح الفصل الصارم بين الفجوات المؤكدة بالبيانات والجدارات ذات الأدلة غير الكافية.'
        : 'Demo evidence-bound gap profile distinguishing documented improvement areas from unassessed competencies.',
      modelUsed: 'demo-baseline',
      reviewedBy: 'demo_manager',
      reviewedAt: '2026-02-05',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-02-01',
      updatedAt: '2026-02-05',
    },
  ];

  const idps: IndividualDevelopmentPlan[] = [
    {
      id: 'demo_idp_1',
      companyId,
      employeeId: emp1.id,
      linkedEmployeeUserId: emp1.linkedUserId,
      departmentId: emp1.departmentId,
      positionId: emp1.positionId,
      positionTitle: positions.find((p) => p.id === emp1.positionId)?.title || 'Senior Specialist',
      managerName: 'Department Manager (Demo)',
      skillsGapId: 'demo_gap_1',
      title: '90-Day Quality & Root Cause Mastery Plan',
      titleAr: 'خطة الـ 90 يوماً لإتقان الجودة وتحليل الأسباب الجذرية',
      developmentObjectives: [
        'Raise RCA closure KPI from 64% baseline to >= 90%',
        'Lead two peer knowledge-sharing briefings on corrective actions',
      ],
      identifiedSkillGaps: ['Root Cause Analysis', 'KPI Variance Reporting'],
      desiredCompetencyLevel: isAr ? 'متقدم في ضمان الجودة' : 'Advanced Quality Assurance Practitioner',
      activities: [
        {
          id: 'act_1',
          title: 'Root Cause Analysis & Quality Assurance',
          type: 'technical_training',
          targetSkill: 'Root Cause Analysis',
          difficulty: 'intermediate',
          estimatedDuration: '16 Hours',
          suggestedCompletionDate: '2026-03-20',
          priority: 'high',
          expectedOutcome: 'Independently author compliant RCA reports within 5 business days',
          successMeasurement: 'Verified completion certificate + Q2 KPI >= 90%',
          catalogCourseId: 'demo_course_1',
          verifiedCourse: true,
          status: 'completed',
        },
        {
          id: 'act_2',
          title: 'Peer Mentoring on Quarterly Quality Audits',
          type: 'mentoring',
          targetSkill: 'Quality Auditing',
          difficulty: 'intermediate',
          estimatedDuration: '4 Weekly Sessions',
          suggestedCompletionDate: '2026-05-15',
          priority: 'medium',
          expectedOutcome: 'Co-lead two department audit reviews with senior QA lead',
          successMeasurement: 'Manager check-in sign-off on audit rubric',
          catalogCourseId: '',
          verifiedCourse: false,
          status: 'in_progress',
        },
      ],
      targetCompletionDate: '2026-06-30',
      reviewDates: ['2026-04-01', '2026-05-15'],
      progressPercent: 70,
      successCriteria: 'Verified RCA course completion and sustained Q2 KPI >= 90%.',
      supportingEvidenceNotes: 'RCA certification verified on March 22; shadowing log updated.',
      aiGenerated: true,
      approvalStatus: 'approved',
      approvedBy: 'demo_manager',
      approvedAt: '2026-02-06',
      managerComments: 'Approved with priority focus on Q1 RCA closure workflow.',
      acknowledgedAt: '2026-02-07',
      employeeAcknowledgmentNote: 'Plan reviewed and accepted.',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-02-05',
      updatedAt: '2026-04-10',
    },
  ];

  const enrollments: TrainingEnrollment[] = [
    {
      id: 'demo_enr_1',
      companyId,
      courseId: 'demo_course_1',
      courseTitle: 'Root Cause Analysis & Quality Assurance',
      courseTitleAr: 'تحليل الأسباب الجذرية وضمان الجودة',
      provider: 'TalentPulse Enterprise Academy',
      category: 'Quality & Compliance',
      deliveryMethod: 'technical_training',
      employeeId: emp1.id,
      linkedEmployeeUserId: emp1.linkedUserId,
      departmentId: emp1.departmentId,
      positionId: emp1.positionId,
      idpId: 'demo_idp_1',
      assignedBy: 'demo',
      assignedByName: 'HR L&D Team (Demo)',
      dueDate: '2026-03-25',
      status: 'completed',
      progressPercent: 100,
      startedAt: '2026-02-15',
      completedAt: '2026-03-20',
      acknowledgedAt: '2026-02-12',
      employeeFeedback: 'Highly practical case studies applied immediately to Q2 incident reviews.',
      employeeRating: 5,
      costAmount: 450,
      certificateFileName: 'RCA_QA_Certificate_Demo.pdf',
      verificationStatus: 'verified',
      verifiedBy: 'demo_hr',
      verifiedAt: '2026-03-22',
      verifierComment: 'Verified certificate on file.',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-02-10',
      updatedAt: '2026-03-22',
    },
    {
      id: 'demo_enr_2',
      companyId,
      courseId: 'demo_course_2',
      courseTitle: 'First-Time Manager Coaching & Feedback',
      courseTitleAr: 'التوجيه والتغذية الراجعة للمديرين الجدد',
      provider: 'Internal Leadership Guild',
      category: 'Leadership Development',
      deliveryMethod: 'leadership',
      employeeId: emp2.id,
      linkedEmployeeUserId: emp2.linkedUserId,
      departmentId: emp2.departmentId,
      positionId: emp2.positionId,
      assignedBy: 'demo',
      assignedByName: 'HR L&D Team (Demo)',
      dueDate: '2026-07-15',
      status: 'in_progress',
      progressPercent: 60,
      startedAt: '2026-04-05',
      acknowledgedAt: '2026-04-02',
      costAmount: 0,
      verificationStatus: 'not_submitted',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-04-01',
      updatedAt: '2026-05-01',
    },
  ];

  // Demo baseline vs post-training KPIs/tasks/evaluations for Effectiveness Comparison demo view
  const demoKpis: KpiMeasurementRecord[] = [
    {
      id: 'demo_kpi_pre',
      companyId,
      employeeId: emp1.id,
      departmentId: emp1.departmentId,
      kpiName: 'RCA Closure Rate',
      metricType: 'percentage',
      direction: 'higher_is_better',
      targetValue: 90,
      actualValue: 58,
      unit: '%',
      measurementPeriod: 'Q1 Baseline',
      periodEndDate: '2026-02-10',
      achievementPercent: 64.4,
      calculationValid: true,
      status: 'approved',
      lastUpdatedDate: '2026-02-10',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-02-10',
      updatedAt: '2026-02-10',
    },
    {
      id: 'demo_kpi_post',
      companyId,
      employeeId: emp1.id,
      departmentId: emp1.departmentId,
      kpiName: 'RCA Closure Rate',
      metricType: 'percentage',
      direction: 'higher_is_better',
      targetValue: 90,
      actualValue: 85,
      unit: '%',
      measurementPeriod: 'Q2 Post-Training',
      periodEndDate: '2026-05-15',
      achievementPercent: 94.4,
      calculationValid: true,
      status: 'approved',
      lastUpdatedDate: '2026-05-15',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-05-15',
      updatedAt: '2026-05-15',
    },
  ];

  const demoTasks: ObjectiveTask[] = [
    {
      id: 'demo_task_pre1',
      companyId,
      objectiveId: 'demo_obj',
      title: 'Q1 Incident Audit Pre-check',
      employeeId: emp1.id,
      departmentId: emp1.departmentId,
      priority: 'medium',
      startDate: '2026-01-15',
      dueDate: '2026-02-12',
      completionPercent: 100,
      status: 'completed',
      isMilestone: false,
      requiresManagerApproval: false,
      completionApprovalStatus: 'not_required',
      completedAt: '2026-02-12',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-01-15',
      updatedAt: '2026-02-12',
    },
    {
      id: 'demo_task_pre2',
      companyId,
      objectiveId: 'demo_obj',
      title: 'Q1 Variance Action Plan',
      employeeId: emp1.id,
      departmentId: emp1.departmentId,
      priority: 'high',
      startDate: '2026-01-20',
      dueDate: '2026-02-28',
      completionPercent: 40,
      status: 'in_progress',
      isMilestone: false,
      requiresManagerApproval: false,
      completionApprovalStatus: 'not_required',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-01-20',
      updatedAt: '2026-02-28',
    },
    {
      id: 'demo_task_post1',
      companyId,
      objectiveId: 'demo_obj',
      title: 'Q2 Root Cause Verification Audit',
      employeeId: emp1.id,
      departmentId: emp1.departmentId,
      priority: 'high',
      startDate: '2026-04-01',
      dueDate: '2026-05-10',
      completionPercent: 100,
      status: 'completed',
      isMilestone: true,
      requiresManagerApproval: true,
      completionApprovalStatus: 'approved',
      completedAt: '2026-05-08',
      isDemo: true,
      createdBy: 'demo',
      createdAt: '2026-04-01',
      updatedAt: '2026-05-08',
    },
  ];

  const demoEvaluations: EmployeeEvaluation[] = [
    {
      id: 'demo_eval_pre',
      companyId,
      cycleId: 'demo_c1',
      periodLabel: 'Q1 2026',
      cycleType: 'quarterly',
      employeeId: emp1.id,
      departmentId: emp1.departmentId,
      templateId: 'demo_t1',
      frameworkId: 'demo_f1',
      dueDate: '2026-02-15',
      status: 'approved',
      calculatedScore: 76.5,
      gradeLabel: 'Meets Expectations',
      approvedAt: '2026-02-15',
      snapshot: {
        employeeName: emp1.fullName,
        employeeNumber: emp1.employeeNumber,
        departmentName: 'Operations',
        positionTitle: 'Specialist',
        templateTitle: 'Core Eval',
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
      createdAt: '2026-02-01',
      updatedAt: '2026-02-15',
    },
    {
      id: 'demo_eval_post',
      companyId,
      cycleId: 'demo_c2',
      periodLabel: 'Q2 2026',
      cycleType: 'quarterly',
      employeeId: emp1.id,
      departmentId: emp1.departmentId,
      templateId: 'demo_t1',
      frameworkId: 'demo_f1',
      dueDate: '2026-05-30',
      status: 'approved',
      calculatedScore: 88.0,
      gradeLabel: 'Exceeds Expectations',
      approvedAt: '2026-05-28',
      snapshot: {
        employeeName: emp1.fullName,
        employeeNumber: emp1.employeeNumber,
        departmentName: 'Operations',
        positionTitle: 'Specialist',
        templateTitle: 'Core Eval',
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
      createdAt: '2026-05-01',
      updatedAt: '2026-05-28',
    },
  ];

  return {
    catalogCourses,
    skillsGaps,
    idps,
    enrollments,
    demoEmployees,
    demoKpis,
    demoTasks,
    demoEvaluations,
  };
}
