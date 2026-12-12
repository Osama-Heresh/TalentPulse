/**
 * Phase 0: Dirty Dozen Adversarial Security Test Matrix for TalentPulse Firestore Rules.
 * Run against Firebase Emulator Suite with @firebase/rules-unit-testing when local emulator is enabled.
 */

export interface AdversarialTestCase {
  id: string;
  pillar: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 'DD-01',
    pillar: 'Email Spoofing Guard',
    description: 'Unverified admin email attempts to create a company',
    operation: 'create',
    path: '/companies/comp_spoof',
    auth: { uid: 'attacker_1', email: 'myflyai@gmail.com', email_verified: false },
    payload: { id: 'comp_spoof', name: 'Spoof Corp', ownerId: 'attacker_1', subscriptionTier: 'enterprise', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    pillar: 'Master Gate (Tenant Isolation)',
    description: 'Member of comp_alpha tries to list departments in comp_beta',
    operation: 'list',
    path: '/companies/comp_beta/departments',
    auth: { uid: 'user_alpha', email: 'alpha@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    pillar: 'PII Isolation',
    description: 'Signed-in peer tries to read another user private PII info',
    operation: 'get',
    path: '/users/user_victim/private/info',
    auth: { uid: 'user_peer', email: 'peer@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    pillar: 'Privilege Escalation Guard',
    description: 'User attempts to self-assign super_admin role in membership doc',
    operation: 'create',
    path: '/companies/comp_alpha/members/user_attacker',
    auth: { uid: 'user_attacker', email: 'attacker@example.com', email_verified: true },
    payload: { userId: 'user_attacker', companyId: 'comp_alpha', displayName: 'Mallory', role: 'super_admin', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    pillar: 'Validation Blueprint (Tier Integrity)',
    description: 'Company creator tries to grant themselves enterprise subscriptionTier',
    operation: 'create',
    path: '/companies/comp_free_ent',
    auth: { uid: 'user_owner', email: 'owner@example.com', email_verified: true },
    payload: { id: 'comp_free_ent', name: 'Free Ent', emailDomain: 'ent.com', country: 'SA', industry: 'technology', size: '50-100', ownerId: 'user_owner', subscriptionTier: 'enterprise', status: 'active', onboardingCompleted: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    pillar: 'Shadow Update Test',
    description: 'Department creation includes undocumented shadow field isVerified',
    operation: 'create',
    path: '/companies/comp_alpha/departments/dept_eng',
    auth: { uid: 'owner_alpha', email: 'owner@alpha.com', email_verified: true },
    payload: { id: 'dept_eng', companyId: 'comp_alpha', name: 'Engineering', code: 'ENG', headcountTarget: 40, status: 'active', createdBy: 'owner_alpha', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    pillar: 'Path Variable Hardening',
    description: 'ID poisoning attempt with invalid characters or excessive length',
    operation: 'create',
    path: `/companies/comp_alpha/departments/${'A'.repeat(200)}`,
    auth: { uid: 'owner_alpha', email: 'owner@alpha.com', email_verified: true },
    payload: { id: 'A'.repeat(200), companyId: 'comp_alpha', name: 'Overflow', code: 'OVR', headcountTarget: 1, status: 'active', createdBy: 'owner_alpha' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    pillar: 'Temporal Integrity',
    description: 'Client supplies backdated timestamp instead of server request.time',
    operation: 'create',
    path: '/users/user_time',
    auth: { uid: 'user_time', email: 'time@example.com', email_verified: true },
    payload: { uid: 'user_time', displayName: 'Time Forger', preferredLocale: 'en', createdAt: new Date('2020-01-01'), updatedAt: new Date('2020-01-01') },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    pillar: 'Atomicity Guarantee',
    description: 'Creating a company without atomic owner membership write in same batch',
    operation: 'create',
    path: '/companies/comp_orphan',
    auth: { uid: 'user_orphan', email: 'orphan@example.com', email_verified: true },
    payload: { id: 'comp_orphan', name: 'Orphan LLC', emailDomain: 'orphan.io', country: 'AE', industry: 'finance', size: '50-100', ownerId: 'user_orphan', subscriptionTier: 'trial', status: 'active', onboardingCompleted: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    pillar: 'Secure List Queries',
    description: 'Signed-in user attempts blanket list on /companies collection',
    operation: 'list',
    path: '/companies',
    auth: { uid: 'user_scraper', email: 'scraper@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    pillar: 'Action-Based Update & Query Enforcer',
    description: 'Employee attempts to mutate notification title instead of read flag',
    operation: 'update',
    path: '/companies/comp_alpha/notifications/notif_1',
    auth: { uid: 'emp_1', email: 'emp1@alpha.com', email_verified: true },
    payload: { title: 'Tampered Alert', read: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    pillar: 'Immortal Field Rule',
    description: 'HR Manager attempts to reassign company ownerId on update',
    operation: 'update',
    path: '/companies/comp_alpha',
    auth: { uid: 'hr_alpha', email: 'hr@alpha.com', email_verified: true },
    payload: { ownerId: 'hr_alpha', name: 'Hijacked Corp' },
    expected: 'PERMISSION_DENIED',
  },
];
