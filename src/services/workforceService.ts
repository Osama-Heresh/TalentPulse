import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import {
  recordAuditLog,
  sanitizeDeptCode,
  sanitizeText,
} from '@/src/services/tenantService';
import { authorizeEmployeeCapacity } from '@/src/services/saasService';
import {
  VALIDATION_LIMITS,
  type AuditLog,
  type Branch,
  type CvSubmission,
  type Employee,
  type EmployeeDocumentRef,
  type EmployeePrivateContact,
  type EmployeeStatus,
  type EvaluationWeights,
  type ExtractedCvData,
  type JobLevel,
  type OrgUnitType,
  type Position,
  type PositionKpi,
  type PositionMatch,
  type Role,
} from '@/src/types/domain';

export { recordAuditLog };

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function sanitizeStringList(arr: string[] | undefined, maxItems: number, maxLen = 180): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((s) => String(s || '').trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeDocumentRefs(docs: EmployeeDocumentRef[] | undefined): EmployeeDocumentRef[] {
  if (!Array.isArray(docs)) return [];
  return docs
    .slice(0, 15)
    .filter((d) => Boolean(d?.storagePath))
    .map((d) => ({
      name: sanitizeText(d.name, 120) || 'document',
      storagePath: sanitizeText(d.storagePath, 400),
      uploadedAt: sanitizeText(d.uploadedAt, 64) || new Date().toISOString(),
    }));
}

async function getIdTokenOrThrow(): Promise<{ uid: string; token: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required.');
  const token = await user.getIdToken();
  return { uid: user.uid, token };
}

export async function listAuditLogs(companyId: string): Promise<AuditLog[]> {
  const path = `companies/${companyId}/auditLogs`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'auditLogs'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AuditLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// =========================================================
// Branches
// =========================================================
export async function listBranches(companyId: string): Promise<Branch[]> {
  const path = `companies/${companyId}/branches`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'branches'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Branch);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBranch(
  companyId: string,
  uid: string,
  actorName: string,
  input: {
    name: string;
    nameAr?: string;
    code: string;
    country: string;
    city: string;
    isHeadquarters: boolean;
  },
  actorRole?: Role,
): Promise<string> {
  const branchId = generateId('br');
  const path = `companies/${companyId}/branches/${branchId}`;
  const name = sanitizeText(input.name, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const nameAr = sanitizeText(input.nameAr, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const code = sanitizeDeptCode(input.code);
  const country = sanitizeText(input.country, VALIDATION_LIMITS.MAX_COUNTRY_LENGTH);
  const city = sanitizeText(input.city, VALIDATION_LIMITS.MAX_CITY_LENGTH);

  const payload: Record<string, unknown> = {
    id: branchId,
    companyId,
    name,
    code,
    country,
    city,
    isHeadquarters: Boolean(input.isHeadquarters),
    status: 'active',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (nameAr) payload.nameAr = nameAr;

  try {
    await setDoc(doc(db, 'companies', companyId, 'branches', branchId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_branch',
      'branch',
      branchId,
      `Created branch ${name} (${code})`,
      {
        actorRole,
        metadata: { code, country, city, isHeadquarters: Boolean(input.isHeadquarters) },
      },
    );
    return branchId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBranch(
  companyId: string,
  branchId: string,
  uid: string,
  actorName: string,
  input: {
    name: string;
    nameAr?: string;
    code: string;
    country: string;
    city: string;
    isHeadquarters: boolean;
    status?: 'active' | 'archived';
  },
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/branches/${branchId}`;
  const code = sanitizeDeptCode(input.code);
  try {
    await updateDoc(doc(db, 'companies', companyId, 'branches', branchId), {
      name: sanitizeText(input.name, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH),
      nameAr: sanitizeText(input.nameAr, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH),
      code,
      country: sanitizeText(input.country, VALIDATION_LIMITS.MAX_COUNTRY_LENGTH),
      city: sanitizeText(input.city, VALIDATION_LIMITS.MAX_CITY_LENGTH),
      isHeadquarters: Boolean(input.isHeadquarters),
      status: input.status ?? 'active',
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      input.status === 'archived' ? 'archive_branch' : 'update_branch',
      'branch',
      branchId,
      `${input.status === 'archived' ? 'Archived' : 'Updated'} branch ${input.name}`,
      {
        actorRole,
        metadata: { code, status: input.status ?? 'active' },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Organization Units / Extended Departments
// =========================================================
export async function createOrgDepartment(
  companyId: string,
  uid: string,
  actorName: string,
  input: {
    name: string;
    nameAr?: string;
    code: string;
    description?: string;
    parentDepartmentId?: string;
    branchId?: string;
    unitType: OrgUnitType;
    headcountTarget: number;
    currentHeadcount?: number;
    managerName?: string;
    managerEmployeeId?: string;
  },
  actorRole?: Role,
): Promise<string> {
  const deptId = generateId('dept');
  const path = `companies/${companyId}/departments/${deptId}`;
  const name = sanitizeText(input.name, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const nameAr = sanitizeText(input.nameAr, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const code = sanitizeDeptCode(input.code);
  const description = sanitizeText(input.description, VALIDATION_LIMITS.MAX_DEPT_DESC_LENGTH);
  const managerName = sanitizeText(input.managerName, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH);
  const headcountTarget = Math.max(
    0,
    Math.min(VALIDATION_LIMITS.MAX_HEADCOUNT_TARGET, Math.round(Number(input.headcountTarget) || 0)),
  );
  const currentHeadcount = Math.max(
    0,
    Math.min(VALIDATION_LIMITS.MAX_HEADCOUNT_TARGET, Math.round(Number(input.currentHeadcount) || 0)),
  );

  const payload: Record<string, unknown> = {
    id: deptId,
    companyId,
    name,
    code,
    unitType: input.unitType,
    headcountTarget,
    currentHeadcount,
    status: 'active',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (nameAr) payload.nameAr = nameAr;
  if (description) payload.description = description;
  if (input.parentDepartmentId) payload.parentDepartmentId = input.parentDepartmentId;
  if (input.branchId) payload.branchId = input.branchId;
  if (managerName) payload.managerName = managerName;
  if (input.managerEmployeeId) payload.managerEmployeeId = input.managerEmployeeId;

  try {
    await setDoc(doc(db, 'companies', companyId, 'departments', deptId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_org_unit',
      'department',
      deptId,
      `Created ${input.unitType} ${name} (${code})`,
      {
        actorRole,
        metadata: { code, unitType: input.unitType, headcountTarget },
      },
    );
    return deptId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrgDepartment(
  companyId: string,
  deptId: string,
  uid: string,
  actorName: string,
  input: {
    name: string;
    nameAr?: string;
    code: string;
    description?: string;
    parentDepartmentId?: string;
    branchId?: string;
    unitType: OrgUnitType;
    headcountTarget: number;
    currentHeadcount?: number;
    managerName?: string;
    managerEmployeeId?: string;
    status?: 'active' | 'archived';
  },
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/departments/${deptId}`;
  const headcountTarget = Math.max(
    0,
    Math.min(VALIDATION_LIMITS.MAX_HEADCOUNT_TARGET, Math.round(Number(input.headcountTarget) || 0)),
  );
  const currentHeadcount = Math.max(
    0,
    Math.min(VALIDATION_LIMITS.MAX_HEADCOUNT_TARGET, Math.round(Number(input.currentHeadcount) || 0)),
  );

  const safeParentId = input.parentDepartmentId === deptId ? '' : input.parentDepartmentId || '';
  const code = sanitizeDeptCode(input.code);

  try {
    await updateDoc(doc(db, 'companies', companyId, 'departments', deptId), {
      name: sanitizeText(input.name, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH),
      nameAr: sanitizeText(input.nameAr, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH),
      code,
      description: sanitizeText(input.description, VALIDATION_LIMITS.MAX_DEPT_DESC_LENGTH),
      parentDepartmentId: safeParentId,
      branchId: input.branchId || '',
      unitType: input.unitType,
      headcountTarget,
      currentHeadcount,
      managerName: sanitizeText(input.managerName, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH),
      managerEmployeeId: input.managerEmployeeId || '',
      status: input.status ?? 'active',
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      input.status === 'archived' ? 'archive_org_unit' : 'update_org_unit',
      'department',
      deptId,
      `${input.status === 'archived' ? 'Archived' : 'Updated'} ${input.unitType} ${input.name}`,
      {
        actorRole,
        metadata: { code, unitType: input.unitType, status: input.status ?? 'active' },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Positions & Job Descriptions
// =========================================================
export async function listPositions(companyId: string): Promise<Position[]> {
  const path = `companies/${companyId}/positions`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'positions'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Position);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PositionInput {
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
}

function normalizeKpis(kpis: PositionKpi[] | undefined): PositionKpi[] {
  if (!Array.isArray(kpis)) return [];
  return kpis.slice(0, 12).map((k, idx) => ({
    id: sanitizeText(k.id || `kpi_${idx}`, 64),
    name: sanitizeText(k.name, 140),
    description: sanitizeText(k.description, 300),
    measurementMethod: sanitizeText(k.measurementMethod, 200),
    target: sanitizeText(k.target, 80),
    unit: sanitizeText(k.unit, 40),
    frequency: k.frequency || 'quarterly',
    weight: Math.max(0, Math.min(100, Math.round(Number(k.weight) || 0))),
    evidence: sanitizeText(k.evidence, 200),
  }));
}

export async function createPosition(
  companyId: string,
  uid: string,
  actorName: string,
  input: PositionInput,
  actorRole?: Role,
): Promise<string> {
  const posId = generateId('pos');
  const path = `companies/${companyId}/positions/${posId}`;
  const title = sanitizeText(input.title, VALIDATION_LIMITS.MAX_POSITION_TITLE_LENGTH);
  const code = sanitizeDeptCode(input.code).slice(0, VALIDATION_LIMITS.MAX_POSITION_CODE_LENGTH);

  const payload: Record<string, unknown> = {
    id: posId,
    companyId,
    title,
    titleAr: sanitizeText(input.titleAr, VALIDATION_LIMITS.MAX_POSITION_TITLE_LENGTH),
    code,
    departmentId: input.departmentId,
    jobFamily: sanitizeText(input.jobFamily, 100) || 'General',
    jobLevel: input.jobLevel,
    reportsToPositionId: input.reportsToPositionId || '',
    approvedCount: Math.max(0, Math.min(10000, Math.round(Number(input.approvedCount) || 1))),
    occupiedCount: Math.max(0, Math.min(10000, Math.round(Number(input.occupiedCount) || 0))),
    jobPurpose: sanitizeText(input.jobPurpose, VALIDATION_LIMITS.MAX_JOB_PURPOSE_LENGTH),
    responsibilities: sanitizeStringList(input.responsibilities, 15, 220),
    dailyDuties: sanitizeStringList(input.dailyDuties, 15, 220),
    requiredQualifications: sanitizeStringList(input.requiredQualifications, 15, 200),
    requiredExperienceYears: Math.max(0, Math.min(60, Math.round(Number(input.requiredExperienceYears) || 0))),
    technicalCompetencies: sanitizeStringList(input.technicalCompetencies, 20, 140),
    behavioralCompetencies: sanitizeStringList(input.behavioralCompetencies, 20, 140),
    certifications: sanitizeStringList(input.certifications, 15, 140),
    requiredSkills: sanitizeStringList(input.requiredSkills, 25, 100),
    kpis: normalizeKpis(input.kpis),
    evaluationWeights: input.evaluationWeights || {
      kpisWeight: 60,
      competenciesWeight: 25,
      behaviorWeight: 15,
    },
    aiGenerated: Boolean(input.aiGenerated),
    approvalStatus: input.approvalStatus,
    approvedBy: input.approvalStatus === 'approved' ? uid : '',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'companies', companyId, 'positions', posId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_position',
      'position',
      posId,
      `Created position ${title} (${code})`,
      {
        actorRole,
        metadata: {
          code,
          departmentId: input.departmentId,
          approvalStatus: input.approvalStatus,
          aiGenerated: Boolean(input.aiGenerated),
        },
      },
    );
    return posId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePosition(
  companyId: string,
  positionId: string,
  uid: string,
  actorName: string,
  input: PositionInput,
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/positions/${positionId}`;
  const title = sanitizeText(input.title, VALIDATION_LIMITS.MAX_POSITION_TITLE_LENGTH);
  const code = sanitizeDeptCode(input.code).slice(0, VALIDATION_LIMITS.MAX_POSITION_CODE_LENGTH);

  try {
    await updateDoc(doc(db, 'companies', companyId, 'positions', positionId), {
      title,
      titleAr: sanitizeText(input.titleAr, VALIDATION_LIMITS.MAX_POSITION_TITLE_LENGTH),
      code,
      departmentId: input.departmentId,
      jobFamily: sanitizeText(input.jobFamily, 100) || 'General',
      jobLevel: input.jobLevel,
      reportsToPositionId: input.reportsToPositionId || '',
      approvedCount: Math.max(0, Math.min(10000, Math.round(Number(input.approvedCount) || 1))),
      occupiedCount: Math.max(0, Math.min(10000, Math.round(Number(input.occupiedCount) || 0))),
      jobPurpose: sanitizeText(input.jobPurpose, VALIDATION_LIMITS.MAX_JOB_PURPOSE_LENGTH),
      responsibilities: sanitizeStringList(input.responsibilities, 15, 220),
      dailyDuties: sanitizeStringList(input.dailyDuties, 15, 220),
      requiredQualifications: sanitizeStringList(input.requiredQualifications, 15, 200),
      requiredExperienceYears: Math.max(0, Math.min(60, Math.round(Number(input.requiredExperienceYears) || 0))),
      technicalCompetencies: sanitizeStringList(input.technicalCompetencies, 20, 140),
      behavioralCompetencies: sanitizeStringList(input.behavioralCompetencies, 20, 140),
      certifications: sanitizeStringList(input.certifications, 15, 140),
      requiredSkills: sanitizeStringList(input.requiredSkills, 25, 100),
      kpis: normalizeKpis(input.kpis),
      evaluationWeights: input.evaluationWeights || {
        kpisWeight: 60,
        competenciesWeight: 25,
        behaviorWeight: 15,
      },
      aiGenerated: Boolean(input.aiGenerated),
      approvalStatus: input.approvalStatus,
      approvedBy: input.approvalStatus === 'approved' ? uid : '',
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      input.approvalStatus === 'approved' ? 'approve_position' : 'update_position',
      'position',
      positionId,
      `Updated position ${title} (${input.approvalStatus})`,
      {
        actorRole,
        metadata: { code, approvalStatus: input.approvalStatus },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Employees & Protected Private Contact / Documents
// =========================================================
export async function listEmployees(companyId: string): Promise<Employee[]> {
  const path = `companies/${companyId}/employees`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'employees'),
      orderBy('createdAt', 'desc'),
      limit(150),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Employee);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getMyLinkedEmployees(companyId: string, uid: string): Promise<Employee[]> {
  const path = `companies/${companyId}/employees`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'employees'),
      where('linkedUserId', '==', uid),
      limit(5),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Employee);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getEmployeePrivateContact(
  companyId: string,
  employeeId: string,
): Promise<EmployeePrivateContact | null> {
  const path = `companies/${companyId}/employees/${employeeId}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'companies', companyId, 'employees', employeeId, 'private', 'contact'));
    return snap.exists() ? (snap.data() as EmployeePrivateContact) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface EmployeeFormInput {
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
  email?: string;
  phone?: string;
  nationalIdRef?: string;
  cvFileName?: string;
  cvStoragePath?: string;
  documents?: EmployeeDocumentRef[];
}

// Backend-mediated upload & download (never generates public download URLs)
export async function uploadEmployeeDocument(
  companyId: string,
  employeeId: string,
  file: File,
  actor?: { actorName?: string; actorRole?: Role },
): Promise<EmployeeDocumentRef> {
  const { uid, token } = await getIdTokenOrThrow();
  const formData = new FormData();
  formData.append('companyId', companyId);
  formData.append('category', 'employee_doc');
  formData.append('employeeId', employeeId);
  formData.append('file', file);

  const res = await fetch('/api/storage/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
      'X-Upload-Category': 'employee_doc',
      'X-Employee-Id': employeeId,
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to upload document.');
  }

  const refDoc: EmployeeDocumentRef = {
    name: file.name.slice(0, 120),
    storagePath: String(data.storagePath),
    uploadedAt: new Date().toISOString(),
  };

  await recordAuditLog(
    companyId,
    uid,
    actor?.actorName || auth.currentUser?.displayName || 'Manager',
    'upload_employee_document',
    'employee',
    employeeId,
    `Uploaded protected document "${refDoc.name}" for employee ${employeeId}`,
    {
      actorRole: actor?.actorRole,
      metadata: {
        fileName: refDoc.name,
        storagePath: refDoc.storagePath,
      },
    },
  );

  return refDoc;
}

export async function downloadProtectedStorageFile(
  companyId: string,
  storagePath: string,
  fileName: string,
): Promise<void> {
  const { token } = await getIdTokenOrThrow();
  const url = `/api/storage/download?companyId=${encodeURIComponent(
    companyId,
  )}&path=${encodeURIComponent(storagePath)}&fileName=${encodeURIComponent(fileName)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson?.message || 'Unable to download protected file.');
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName || 'document';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

export async function deleteProtectedStorageObject(
  companyId: string,
  storagePath: string,
  employeeId?: string,
  actor?: { actorName?: string; actorRole?: Role },
): Promise<{ deletedInStorage: boolean; reason?: string }> {
  const { uid, token } = await getIdTokenOrThrow();
  const res = await fetch('/api/storage/object', {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, path: storagePath }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to delete protected file.');
  }

  await recordAuditLog(
    companyId,
    uid,
    actor?.actorName || auth.currentUser?.displayName || 'Admin',
    'delete_protected_document',
    employeeId ? 'employee' : 'storageObject',
    employeeId || storagePath,
    `Removed protected document (${storagePath.split('/').pop() || storagePath})`,
    {
      actorRole: actor?.actorRole,
      metadata: {
        storagePath,
        deletedInStorage: Boolean(data.deletedInStorage),
      },
    },
  );

  return {
    deletedInStorage: Boolean(data.deletedInStorage),
    reason: data.reason,
  };
}

export async function createEmployeeWithContact(
  companyId: string,
  uid: string,
  actorName: string,
  input: EmployeeFormInput,
  actorRole?: Role,
): Promise<string> {
  await authorizeEmployeeCapacity(companyId, input.status === 'active' ? 1 : 0);

  const empId = generateId('emp');
  const path = `companies/${companyId}/employees/${empId}`;

  const empPayload: Record<string, unknown> = {
    id: empId,
    companyId,
    employeeNumber: sanitizeText(input.employeeNumber, 40) || `EMP-${Date.now().toString().slice(-4)}`,
    fullName: sanitizeText(input.fullName, 140),
    fullNameAr: sanitizeText(input.fullNameAr, 140),
    status: input.status,
    departmentId: input.departmentId,
    positionId: input.positionId || '',
    branchId: input.branchId || '',
    managerEmployeeId: input.managerEmployeeId || '',
    hireDate: sanitizeText(input.hireDate, 32),
    employmentHistory: sanitizeStringList(input.employmentHistory, 15, 200),
    trainingHistory: sanitizeStringList(input.trainingHistory, 20, 180),
    certifications: sanitizeStringList(input.certifications, 20, 140),
    skills: sanitizeStringList(input.skills, 35, 80),
    education: sanitizeStringList(input.education, 10, 180),
    languages: sanitizeStringList(input.languages, 10, 60),
    previousEvaluationsSummary: sanitizeText(input.previousEvaluationsSummary, 1000),
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const contactPayload: Record<string, unknown> = {
    employeeId: empId,
    companyId,
    email: sanitizeText(input.email, 160),
    phone: sanitizeText(input.phone, 40),
    nationalIdRef: sanitizeText(input.nationalIdRef, 80),
    cvFileName: sanitizeText(input.cvFileName, 160),
    cvStoragePath: sanitizeText(input.cvStoragePath, 400),
    documents: sanitizeDocumentRefs(input.documents),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'companies', companyId, 'employees', empId), empPayload);
    batch.set(doc(db, 'companies', companyId, 'employees', empId, 'private', 'contact'), contactPayload);
    await batch.commit();
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_employee',
      'employee',
      empId,
      `Registered employee ${input.fullName} (${empPayload.employeeNumber})`,
      {
        actorRole,
        metadata: {
          employeeNumber: String(empPayload.employeeNumber),
          departmentId: input.departmentId,
          status: input.status,
        },
      },
    );
    return empId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateEmployeeWithContact(
  companyId: string,
  employeeId: string,
  uid: string,
  actorName: string,
  input: EmployeeFormInput,
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/employees/${employeeId}`;
  try {
    const existingSnap = await getDoc(doc(db, 'companies', companyId, 'employees', employeeId));
    const existingStatus = existingSnap.exists()
      ? (existingSnap.data() as { status?: EmployeeStatus }).status
      : undefined;
    const isActivating = existingStatus !== 'active' && input.status === 'active';
    await authorizeEmployeeCapacity(companyId, isActivating ? 1 : 0);

    const batch = writeBatch(db);
    batch.update(doc(db, 'companies', companyId, 'employees', employeeId), {
      employeeNumber: sanitizeText(input.employeeNumber, 40),
      fullName: sanitizeText(input.fullName, 140),
      fullNameAr: sanitizeText(input.fullNameAr, 140),
      status: input.status,
      departmentId: input.departmentId,
      positionId: input.positionId || '',
      branchId: input.branchId || '',
      managerEmployeeId: input.managerEmployeeId || '',
      hireDate: sanitizeText(input.hireDate, 32),
      employmentHistory: sanitizeStringList(input.employmentHistory, 15, 200),
      trainingHistory: sanitizeStringList(input.trainingHistory, 20, 180),
      certifications: sanitizeStringList(input.certifications, 20, 140),
      skills: sanitizeStringList(input.skills, 35, 80),
      education: sanitizeStringList(input.education, 10, 180),
      languages: sanitizeStringList(input.languages, 10, 60),
      previousEvaluationsSummary: sanitizeText(input.previousEvaluationsSummary, 1000),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'companies', companyId, 'employees', employeeId, 'private', 'contact'), {
      employeeId,
      companyId,
      email: sanitizeText(input.email, 160),
      phone: sanitizeText(input.phone, 40),
      nationalIdRef: sanitizeText(input.nationalIdRef, 80),
      cvFileName: sanitizeText(input.cvFileName, 160),
      cvStoragePath: sanitizeText(input.cvStoragePath, 400),
      documents: sanitizeDocumentRefs(input.documents),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'update_employee',
      'employee',
      employeeId,
      `Updated employee profile ${input.fullName} (status: ${input.status})`,
      {
        actorRole,
        metadata: {
          employeeNumber: sanitizeText(input.employeeNumber, 40),
          departmentId: input.departmentId,
          status: input.status,
        },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// CV Submissions Queue
// =========================================================
export async function listCvSubmissions(companyId: string): Promise<CvSubmission[]> {
  const path = `companies/${companyId}/cvSubmissions`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'cvSubmissions'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CvSubmission);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadCvToStorage(
  companyId: string,
  file: File,
): Promise<{ storagePath: string }> {
  const { token } = await getIdTokenOrThrow();
  const formData = new FormData();
  formData.append('companyId', companyId);
  formData.append('category', 'cv');
  formData.append('file', file);

  const res = await fetch('/api/storage/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
      'X-Upload-Category': 'cv',
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to upload CV file to secure storage.');
  }
  return { storagePath: String(data.storagePath) };
}

export async function createCvSubmission(
  companyId: string,
  uid: string,
  input: {
    fileName: string;
    fileType: 'pdf' | 'docx' | 'doc' | 'txt';
    fileSizeBytes: number;
    storagePath?: string;
    extractedData: ExtractedCvData;
    duplicateMatchEmployeeId?: string;
  },
  actor?: { actorName?: string; actorRole?: Role },
): Promise<string> {
  const subId = generateId('cv');
  const path = `companies/${companyId}/cvSubmissions/${subId}`;

  try {
    await setDoc(doc(db, 'companies', companyId, 'cvSubmissions', subId), {
      id: subId,
      companyId,
      fileName: sanitizeText(input.fileName, 180),
      fileType: input.fileType,
      fileSizeBytes: Math.max(0, Math.min(10485760, Math.round(input.fileSizeBytes))),
      storagePath: sanitizeText(input.storagePath, 400),
      status: 'pending_review',
      extractedData: input.extractedData,
      duplicateMatchEmployeeId: input.duplicateMatchEmployeeId || '',
      linkedEmployeeId: '',
      uploadedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actor?.actorName || auth.currentUser?.displayName || 'Manager',
      'create_cv_submission',
      'cvSubmission',
      subId,
      `Uploaded and parsed CV ${sanitizeText(input.fileName, 120)} (${input.fileType})`,
      {
        actorRole: actor?.actorRole,
        metadata: {
          fileType: input.fileType,
          fileSizeBytes: Math.round(input.fileSizeBytes),
          storedInBucket: Boolean(input.storagePath),
        },
      },
    );
    return subId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approveCvSubmission(
  companyId: string,
  submissionId: string,
  uid: string,
  actorName: string,
  extractedData: ExtractedCvData,
  linkedEmployeeId: string,
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/cvSubmissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'cvSubmissions', submissionId), {
      status: 'approved',
      extractedData,
      linkedEmployeeId,
      reviewedBy: uid,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'approve_cv',
      'cvSubmission',
      submissionId,
      `Approved CV extraction for ${extractedData.fullName} -> employee ${linkedEmployeeId}`,
      {
        actorRole,
        metadata: { linkedEmployeeId },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rejectCvSubmission(
  companyId: string,
  submissionId: string,
  uid: string,
  actorName: string,
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/cvSubmissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'cvSubmissions', submissionId), {
      status: 'rejected',
      reviewedBy: uid,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'reject_cv',
      'cvSubmission',
      submissionId,
      `Rejected CV submission ${submissionId}`,
      { actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// AI Employee-to-Position Matches
// =========================================================
export async function listPositionMatches(companyId: string): Promise<PositionMatch[]> {
  const path = `companies/${companyId}/positionMatches`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'positionMatches'),
      orderBy('createdAt', 'desc'),
      limit(80),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PositionMatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPositionMatch(
  companyId: string,
  uid: string,
  input: {
    employeeId: string;
    positionId: string;
    matchScore: number;
    matchingQualifications: string[];
    relevantExperience: string[];
    matchingSkills: string[];
    missingCompetencies: string[];
    trainingRequirements: string[];
    explanation: string;
  },
  actor?: { actorName?: string; actorRole?: Role },
): Promise<string> {
  const matchId = generateId('match');
  const path = `companies/${companyId}/positionMatches/${matchId}`;

  try {
    await setDoc(doc(db, 'companies', companyId, 'positionMatches', matchId), {
      id: matchId,
      companyId,
      employeeId: input.employeeId,
      positionId: input.positionId,
      matchScore: Math.max(0, Math.min(100, Math.round(input.matchScore))),
      matchingQualifications: sanitizeStringList(input.matchingQualifications, 15, 180),
      relevantExperience: sanitizeStringList(input.relevantExperience, 15, 180),
      matchingSkills: sanitizeStringList(input.matchingSkills, 25, 100),
      missingCompetencies: sanitizeStringList(input.missingCompetencies, 20, 140),
      trainingRequirements: sanitizeStringList(input.trainingRequirements, 15, 180),
      explanation: sanitizeText(input.explanation, 1500),
      reviewStatus: 'pending',
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actor?.actorName || auth.currentUser?.displayName || 'Manager',
      'create_position_match',
      'positionMatch',
      matchId,
      `Generated AI position match (${Math.round(input.matchScore)}%) for employee ${input.employeeId}`,
      {
        actorRole: actor?.actorRole,
        metadata: {
          employeeId: input.employeeId,
          positionId: input.positionId,
          matchScore: Math.round(input.matchScore),
        },
      },
    );
    return matchId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reviewPositionMatch(
  companyId: string,
  match: PositionMatch,
  decision: 'approved' | 'rejected',
  uid: string,
  actorName: string,
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/positionMatches/${match.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'companies', companyId, 'positionMatches', match.id), {
      reviewStatus: decision,
      reviewedBy: uid,
      updatedAt: serverTimestamp(),
    });
    if (decision === 'approved') {
      batch.update(doc(db, 'companies', companyId, 'employees', match.employeeId), {
        positionId: match.positionId,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      decision === 'approved' ? 'approve_position_match' : 'reject_position_match',
      'positionMatch',
      match.id,
      `${decision === 'approved' ? 'Approved' : 'Rejected'} position assignment match (${match.matchScore}%) for employee ${match.employeeId}`,
      {
        actorRole,
        metadata: {
          employeeId: match.employeeId,
          positionId: match.positionId,
          matchScore: match.matchScore,
          decision,
        },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
