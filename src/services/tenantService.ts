import type { User } from 'firebase/auth';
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
  VALIDATION_LIMITS,
  type Company,
  type CompanyMember,
  type CompanyNotification,
  type CompanySize,
  type Department,
  type Industry,
  type Locale,
  type Role,
  type UserMembershipPointer,
  type UserProfile,
} from '@/src/types/domain';

function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || 'tenant';
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function sanitizeText(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function sanitizeDeptCode(value: string): string {
  const cleaned = value
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, VALIDATION_LIMITS.MAX_DEPT_CODE_LENGTH);
  return cleaned || 'DEPT-01';
}

const VALID_ROLE_SET = new Set<Role>([
  'super_admin',
  'company_owner',
  'hr_manager',
  'dept_manager',
  'supervisor',
  'employee',
]);

function sanitizeAuditMetadata(
  raw?: Record<string, string | number | boolean | undefined>,
): Record<string, string | number | boolean> | undefined {
  if (!raw) return undefined;
  const entries = Object.entries(raw)
    .filter(([, v]) => v !== undefined && v !== '')
    .slice(0, 10);
  if (entries.length === 0) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of entries) {
    const cleanKey = k.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40);
    if (!cleanKey) continue;
    if (typeof v === 'string') {
      out[cleanKey] = v.slice(0, 160);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[cleanKey] = v;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export async function recordAuditLog(
  companyId: string,
  actorUid: string,
  actorName: string,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  options?: {
    actorRole?: Role;
    metadata?: Record<string, string | number | boolean | undefined>;
  },
): Promise<void> {
  const logId = generateId('audit');
  const path = `companies/${companyId}/auditLogs/${logId}`;
  const cleanMeta = sanitizeAuditMetadata(options?.metadata);
  const payload: Record<string, unknown> = {
    id: logId,
    companyId,
    actorUid,
    actorName: sanitizeText(actorName, 120) || 'User',
    action: sanitizeText(action, 80),
    entityType: sanitizeText(entityType, 60),
    entityId: sanitizeText(entityId, 128),
    summary: sanitizeText(summary, 300),
    createdAt: serverTimestamp(),
  };
  if (options?.actorRole && VALID_ROLE_SET.has(options.actorRole)) {
    payload.actorRole = options.actorRole;
  }
  if (cleanMeta) {
    payload.metadata = cleanMeta;
  }

  try {
    await setDoc(doc(db, 'companies', companyId, 'auditLogs', logId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function checkIsSuperAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean,
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === 'myflyai@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(
  user: User,
  preferredLocale: Locale,
): Promise<UserProfile | null> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    if (!user.emailVerified) {
      return null;
    }

    const displayName = sanitizeText(
      user.displayName || user.email?.split('@')[0] || 'Enterprise User',
      VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH,
    );
    const photoUrl = user.photoURL
      ? sanitizeText(user.photoURL, VALIDATION_LIMITS.MAX_LOGO_URL_LENGTH)
      : undefined;

    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      preferredLocale,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (photoUrl) {
      payload.photoUrl = photoUrl;
    }

    await setDoc(userRef, payload);

    if (user.email) {
      const privatePath = `users/${user.uid}/private/info`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          uid: user.uid,
          email: sanitizeText(user.email, 160),
          updatedAt: serverTimestamp(),
        });
      } catch (privateErr) {
        handleFirestoreError(privateErr, OperationType.WRITE, privatePath);
      }
    }

    const fresh = await getDoc(userRef);
    return fresh.exists() ? (fresh.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function updateUserPreferredLocale(uid: string, preferredLocale: Locale): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredLocale,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserActiveCompany(uid: string, activeCompanyId: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeCompanyId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserMemberships(uid: string): Promise<UserMembershipPointer[]> {
  const path = `users/${uid}/memberships`;
  try {
    const q = query(collection(db, 'users', uid, 'memberships'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserMembershipPointer);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCompanyAndMember(
  companyId: string,
  uid: string,
): Promise<{ company: Company | null; member: CompanyMember | null }> {
  const companyPath = `companies/${companyId}`;
  const memberPath = `companies/${companyId}/members/${uid}`;
  try {
    const [companySnap, memberSnap] = await Promise.all([
      getDoc(doc(db, 'companies', companyId)),
      getDoc(doc(db, 'companies', companyId, 'members', uid)),
    ]);
    return {
      company: companySnap.exists() ? (companySnap.data() as Company) : null,
      member: memberSnap.exists() ? (memberSnap.data() as CompanyMember) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${companyPath} | ${memberPath}`);
  }
}

// Backend-mediated logo upload (replaces unauthenticated client Storage SDK call)
export async function uploadCompanyLogo(companyId: string, file: File): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required.');
  }
  const token = await user.getIdToken();
  const formData = new FormData();
  formData.append('companyId', companyId);
  formData.append('category', 'company_logo');
  formData.append('file', file);

  const res = await fetch('/api/storage/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
      'X-Upload-Category': 'company_logo',
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to upload company logo.');
  }
  if (!data?.logoUrl) {
    throw new Error('Logo URL was not returned by storage service.');
  }
  return String(data.logoUrl);
}

export interface OnboardingInput {
  companyId?: string;
  name: string;
  nameAr?: string;
  website?: string;
  emailDomain: string;
  country: string;
  industry: Industry;
  size: CompanySize;
  logoUrl?: string;
}

export async function createCompanyWithOnboarding(
  uid: string,
  userDisplayName: string,
  input: OnboardingInput,
): Promise<string> {
  const companyId = input.companyId || generateId(`comp_${sanitizeId(input.name)}`);
  const name = sanitizeText(input.name, VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH);
  const nameAr = sanitizeText(input.nameAr, VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH);
  const website = sanitizeText(input.website, VALIDATION_LIMITS.MAX_WEBSITE_LENGTH);
  const emailDomain = sanitizeText(input.emailDomain, VALIDATION_LIMITS.MAX_EMAIL_DOMAIN_LENGTH).toLowerCase();
  const country = sanitizeText(input.country, VALIDATION_LIMITS.MAX_COUNTRY_LENGTH);
  const logoUrl = sanitizeText(input.logoUrl, VALIDATION_LIMITS.MAX_LOGO_URL_LENGTH);
  const safeDisplayName = sanitizeText(userDisplayName, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH) || 'Owner';

  const companyPayload: Record<string, unknown> = {
    id: companyId,
    name,
    emailDomain,
    country,
    industry: input.industry,
    size: input.size,
    ownerId: uid,
    subscriptionTier: 'trial',
    status: 'active',
    onboardingCompleted: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (nameAr) companyPayload.nameAr = nameAr;
  if (website) companyPayload.website = website;
  if (logoUrl) companyPayload.logoUrl = logoUrl;

  const memberPayload: Record<string, unknown> = {
    userId: uid,
    companyId,
    displayName: safeDisplayName,
    role: 'company_owner',
    jobTitle: 'Company Owner',
    status: 'active',
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const pointerPayload: Record<string, unknown> = {
    companyId,
    userId: uid,
    role: 'company_owner',
    companyName: name,
    industry: input.industry,
    status: 'active',
    joinedAt: serverTimestamp(),
  };
  if (nameAr) pointerPayload.companyNameAr = nameAr;

  const batchPath = `companies/${companyId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'companies', companyId), companyPayload);
    batch.set(doc(db, 'companies', companyId, 'members', uid), memberPayload);
    batch.set(doc(db, 'users', uid, 'memberships', companyId), pointerPayload);
    batch.update(doc(db, 'users', uid), {
      activeCompanyId: companyId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }

  // Create welcome notification & immutable workspace initialization audit log
  const notifId = generateId('notif');
  const notifPath = `companies/${companyId}/notifications/${notifId}`;
  try {
    await setDoc(doc(db, 'companies', companyId, 'notifications', notifId), {
      id: notifId,
      companyId,
      recipientUid: uid,
      title: `Workspace initialized for ${name}`,
      titleAr: `تم تهيئة مساحة العمل لشركة ${nameAr || name}`,
      body: 'Multi-tenant isolation is active. Start by configuring your organizational departments in the Departments module.',
      bodyAr: 'تم تفعيل العزل التام لبيانات الشركة. ابدأ بتأسيس الإدارات والأقسام من وحدة الإدارات.',
      category: 'onboarding',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, notifPath);
  }

  await recordAuditLog(
    companyId,
    uid,
    safeDisplayName,
    'initialize_company_workspace',
    'company',
    companyId,
    `Initialized isolated tenant workspace for ${name}`,
    {
      actorRole: 'company_owner',
      metadata: {
        industry: input.industry,
        size: input.size,
        country,
      },
    },
  );

  return companyId;
}

export async function updateCompanyProfile(
  companyId: string,
  uid: string,
  patch: {
    name: string;
    nameAr?: string;
    website?: string;
    emailDomain: string;
    country: string;
    industry: Industry;
    size: CompanySize;
    logoUrl?: string;
  },
  actor?: { actorName?: string; actorRole?: Role },
): Promise<void> {
  const companyPath = `companies/${companyId}`;
  const name = sanitizeText(patch.name, VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH);
  const nameAr = sanitizeText(patch.nameAr, VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH);
  const website = sanitizeText(patch.website, VALIDATION_LIMITS.MAX_WEBSITE_LENGTH);
  const emailDomain = sanitizeText(patch.emailDomain, VALIDATION_LIMITS.MAX_EMAIL_DOMAIN_LENGTH).toLowerCase();
  const country = sanitizeText(patch.country, VALIDATION_LIMITS.MAX_COUNTRY_LENGTH);
  const logoUrl = sanitizeText(patch.logoUrl, VALIDATION_LIMITS.MAX_LOGO_URL_LENGTH);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'companies', companyId), {
      name,
      nameAr,
      website,
      emailDomain,
      country,
      industry: patch.industry,
      size: patch.size,
      logoUrl,
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'memberships', companyId), {
      companyName: name,
      companyNameAr: nameAr,
      industry: patch.industry,
    });
    await batch.commit();

    await recordAuditLog(
      companyId,
      uid,
      actor?.actorName || auth.currentUser?.displayName || 'Company Admin',
      'update_company_profile',
      'company',
      companyId,
      `Updated company profile settings for ${name}`,
      {
        actorRole: actor?.actorRole,
        metadata: {
          industry: patch.industry,
          size: patch.size,
          country,
          hasLogo: Boolean(logoUrl),
        },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, companyPath);
  }
}

export async function listCompanyDepartments(companyId: string): Promise<Department[]> {
  const path = `companies/${companyId}/departments`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'departments'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Department);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDepartment(
  companyId: string,
  uid: string,
  input: {
    name: string;
    nameAr?: string;
    code: string;
    headcountTarget: number;
    managerName?: string;
  },
  actor?: { actorName?: string; actorRole?: Role },
): Promise<void> {
  const deptId = generateId('dept');
  const path = `companies/${companyId}/departments/${deptId}`;
  const name = sanitizeText(input.name, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const nameAr = sanitizeText(input.nameAr, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const code = sanitizeDeptCode(input.code);
  const managerName = sanitizeText(input.managerName, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH);
  const headcountTarget = Math.max(
    0,
    Math.min(VALIDATION_LIMITS.MAX_HEADCOUNT_TARGET, Math.round(Number(input.headcountTarget) || 0)),
  );

  const payload: Record<string, unknown> = {
    id: deptId,
    companyId,
    name,
    code,
    headcountTarget,
    status: 'active',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (nameAr) payload.nameAr = nameAr;
  if (managerName) payload.managerName = managerName;

  try {
    await setDoc(doc(db, 'companies', companyId, 'departments', deptId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actor?.actorName || auth.currentUser?.displayName || 'Manager',
      'create_department',
      'department',
      deptId,
      `Created department ${name} (${code})`,
      {
        actorRole: actor?.actorRole,
        metadata: { code, headcountTarget },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDepartment(
  companyId: string,
  departmentId: string,
  input: {
    name: string;
    nameAr?: string;
    code: string;
    headcountTarget: number;
    managerName?: string;
    status?: 'active' | 'archived';
  },
  actor?: { uid?: string; actorName?: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/departments/${departmentId}`;
  const name = sanitizeText(input.name, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const nameAr = sanitizeText(input.nameAr, VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH);
  const code = sanitizeDeptCode(input.code);
  const managerName = sanitizeText(input.managerName, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH);
  const headcountTarget = Math.max(
    0,
    Math.min(VALIDATION_LIMITS.MAX_HEADCOUNT_TARGET, Math.round(Number(input.headcountTarget) || 0)),
  );

  try {
    await updateDoc(doc(db, 'companies', companyId, 'departments', departmentId), {
      name,
      nameAr,
      code,
      headcountTarget,
      managerName,
      status: input.status ?? 'active',
      updatedAt: serverTimestamp(),
    });
    const actorUid = actor?.uid || auth.currentUser?.uid;
    if (actorUid) {
      await recordAuditLog(
        companyId,
        actorUid,
        actor?.actorName || auth.currentUser?.displayName || 'Manager',
        input.status === 'archived' ? 'archive_department' : 'update_department',
        'department',
        departmentId,
        `${input.status === 'archived' ? 'Archived' : 'Updated'} department ${name} (${code})`,
        {
          actorRole: actor?.actorRole,
          metadata: { code, status: input.status ?? 'active', headcountTarget },
        },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listCompanyMembers(companyId: string): Promise<CompanyMember[]> {
  const path = `companies/${companyId}/members`;
  try {
    const q = query(collection(db, 'companies', companyId, 'members'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CompanyMember);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listUserNotifications(
  companyId: string,
  uid: string,
): Promise<CompanyNotification[]> {
  const path = `companies/${companyId}/notifications`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'notifications'),
      where('recipientUid', '==', uid),
      limit(80),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CompanyNotification);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(companyId: string, notificationId: string): Promise<void> {
  const path = `companies/${companyId}/notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'notifications', notificationId), {
      read: true,
      readAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(
  companyId: string,
  notificationIds: string[],
): Promise<void> {
  if (notificationIds.length === 0) return;
  const path = `companies/${companyId}/notifications`;
  const readAt = new Date().toISOString();
  try {
    const batch = writeBatch(db);
    notificationIds.slice(0, 100).forEach((id) => {
      batch.update(doc(db, 'companies', companyId, 'notifications', id), {
        read: true,
        readAt,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
