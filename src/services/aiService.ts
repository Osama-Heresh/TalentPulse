import { auth } from '@/src/lib/firebase';
import type {
  Employee,
  EvaluationWeights,
  ExtractedCvData,
  JobLevel,
  Locale,
  Position,
  PositionKpi,
  WorkforceBrief,
} from '@/src/types/domain';

async function getBearerHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required.');
  }
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    ...extra,
  };
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data?.message) return String(data.message);
  } catch {
    // ignore parse failure
  }
  return fallback;
}

export async function fetchAiStatus(): Promise<{ configured: boolean; model: string }> {
  try {
    const user = auth.currentUser;
    if (!user) return { configured: false, model: 'gemini-4-hydrogen' };
    const headers = await getBearerHeaders();
    const res = await fetch('/api/ai/status', { headers });
    if (!res.ok) return { configured: false, model: 'gemini-4-hydrogen' };
    return res.json();
  } catch {
    return { configured: false, model: 'gemini-4-hydrogen' };
  }
}

export async function generateWorkforceBrief(payload: {
  companyId: string;
  companyName: string;
  industry: string;
  size: string;
  country: string;
  departmentCount: number;
  locale: Locale;
}): Promise<WorkforceBrief> {
  const headers = await getBearerHeaders({
    'Content-Type': 'application/json',
    'X-Company-Id': payload.companyId,
  });
  const res = await fetch('/api/ai/workforce-brief', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to generate workforce brief.'));
  }
  const data = await res.json();
  return data.brief as WorkforceBrief;
}

export interface GeneratedPositionDraft {
  titleEn: string;
  titleAr: string;
  jobFamily: string;
  jobPurpose: string;
  responsibilities: string[];
  dailyDuties: string[];
  requiredQualifications: string[];
  requiredExperienceYears: number;
  technicalCompetencies: string[];
  behavioralCompetencies: string[];
  certifications: string[];
  requiredSkills: string[];
  evaluationWeights: EvaluationWeights;
}

export async function generatePositionDescriptionAi(payload: {
  companyId: string;
  industry: string;
  departmentName: string;
  title: string;
  seniorityLevel: JobLevel;
  jobPurpose: string;
  additionalInstructions?: string;
  locale: Locale;
}): Promise<GeneratedPositionDraft> {
  const headers = await getBearerHeaders({
    'Content-Type': 'application/json',
    'X-Company-Id': payload.companyId,
  });
  const res = await fetch('/api/ai/generate-job-description', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to generate job description.'));
  }
  const data = await res.json();
  return data.positionDraft as GeneratedPositionDraft;
}

export async function generatePositionKpisAi(payload: {
  companyId: string;
  industry: string;
  departmentName: string;
  title: string;
  seniorityLevel: JobLevel;
  jobPurpose: string;
  responsibilities?: string[];
  locale: Locale;
}): Promise<PositionKpi[]> {
  const headers = await getBearerHeaders({
    'Content-Type': 'application/json',
    'X-Company-Id': payload.companyId,
  });
  const res = await fetch('/api/ai/generate-kpis', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to generate KPIs.'));
  }
  const data = await res.json();
  return data.kpis as PositionKpi[];
}

export async function parseCvFileAi(
  companyId: string,
  file: File,
  locale: Locale,
): Promise<{
  fileName: string;
  fileType: 'pdf' | 'docx' | 'doc' | 'txt';
  fileSizeBytes: number;
  extractedData: ExtractedCvData;
}> {
  const headers = await getBearerHeaders({
    'X-Company-Id': companyId,
  });
  const formData = new FormData();
  formData.append('companyId', companyId);
  formData.append('file', file);
  formData.append('locale', locale);

  const res = await fetch('/api/ai/parse-cv', {
    method: 'POST',
    headers,
    body: formData,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to parse CV file.'));
  }
  return res.json();
}

export interface GeneratedMatchResult {
  matchScore: number;
  matchingQualifications: string[];
  relevantExperience: string[];
  matchingSkills: string[];
  missingCompetencies: string[];
  trainingRequirements: string[];
  explanation: string;
}

export async function matchEmployeeToPositionAi(
  companyId: string,
  employee: Employee,
  position: Position,
  locale: Locale,
): Promise<GeneratedMatchResult> {
  const headers = await getBearerHeaders({
    'Content-Type': 'application/json',
    'X-Company-Id': companyId,
  });
  const res = await fetch('/api/ai/match-employee-position', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      companyId,
      employeeId: employee.id,
      positionId: position.id,
      locale,
    }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to run employee-to-position match.'));
  }
  const data = await res.json();
  return data.match as GeneratedMatchResult;
}
