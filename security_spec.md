# TalentPulse — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every company-owned resource (`/companies/{companyId}/members`, `/departments`, `/notifications`) MUST verify active membership in `/companies/{companyId}/members/{request.auth.uid}` (or platform Super Admin status). No cross-tenant reads or writes are permitted.
2. **PII Isolation**: User contact details (`email`, `phone`) live exclusively in `/users/{userId}/private/info`, readable and writable only by the owning user or a verified SaaS Super Admin.
3. **No Self-Assigned Roles or Tiers**: A user cannot assign themselves `super_admin`, `hr_manager`, or `enterprise` subscription tier. Company creation strictly enforces `ownerId == request.auth.uid`, `subscriptionTier == 'trial'`, and atomic creation of the `company_owner` member document via `existsAfter`/`getAfter`.
4. **Verified Identity Mandate**: All state-mutating operations require `request.auth != null && request.auth.token.email_verified == true`.
5. **Immutable Audit & Ownership Fields**: `id`, `companyId`, `ownerId`, `createdBy`, `createdAt`, and `joinedAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
6. **Terminal State Locking**: Suspended companies (`status == 'suspended'`) and archived departments (`status == 'archived'`) cannot be modified by tenant users; only a verified Super Admin or authorized manager (for reactivation where allowed) may intervene.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Spoofing**: Request with `auth.token.email = 'myflyai@gmail.com'` and `email_verified = false` attempting to read/write `/admins` or `/companies`. -> **Expected: PERMISSION_DENIED**.
2. **Cross-Tenant Read**: Authenticated member of `comp_alpha` attempting `get` or `list` on `/companies/comp_beta/departments`. -> **Expected: PERMISSION_DENIED**.
3. **PII Scrape**: Authenticated user A attempting `get` on `/users/user_b/private/info`. -> **Expected: PERMISSION_DENIED**.
4. **Self-Assigned Super Admin**: User creating `/companies/comp_a/members/uid` with `role: 'super_admin'`. -> **Expected: PERMISSION_DENIED**.
5. **Subscription Tier Tampering**: User creating `/companies/comp_a` with `subscriptionTier: 'enterprise'` instead of `'trial'`. -> **Expected: PERMISSION_DENIED**.
6. **Shadow Ghost Field Injection**: Creating or updating a department with an undocumented field `isVerified: true` or `adminOverride: true`. -> **Expected: PERMISSION_DENIED**.
7. **ID Poisoning**: Creating a document with a 1,500-character ID or invalid path characters (`../hack`). -> **Expected: PERMISSION_DENIED**.
8. **Client Timestamp Forgery**: Creating a company with `createdAt` set to a backdated timestamp instead of `serverTimestamp()` (`request.time`). -> **Expected: PERMISSION_DENIED**.
9. **Orphan Company Creation**: Creating `/companies/comp_a` without an atomic `/companies/comp_a/members/{uid}` owner record in the same batch. -> **Expected: PERMISSION_DENIED**.
10. **Blanket List Scraping**: Listing `/companies` or `/users` directly without tenant-scoped authorization. -> **Expected: PERMISSION_DENIED**.
11. **Notification Hijacking**: User A listing `/companies/comp_a/notifications` without `recipientUid == request.auth.uid` or updating `body` instead of `read`. -> **Expected: PERMISSION_DENIED**.
12. **Immutable Owner Overwrite**: HR Manager updating `/companies/comp_a` to change `ownerId` to their own UID. -> **Expected: PERMISSION_DENIED**.
