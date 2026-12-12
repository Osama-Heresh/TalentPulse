import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/src/lib/firebase';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  fetchPlatformSession,
  fetchTenantSaasSummary,
  type PlatformSessionResponse,
} from '@/src/services/saasService';
import {
  checkIsSuperAdmin,
  ensureUserProfile,
  fetchCompanyAndMember,
  fetchUserMemberships,
  updateUserActiveCompany,
} from '@/src/services/tenantService';
import type {
  Company,
  CompanyMember,
  EntitlementSnapshot,
  Role,
  UserMembershipPointer,
  UserProfile,
} from '@/src/types/domain';

const DEFAULT_PLATFORM_SESSION: PlatformSessionResponse = {
  isPlatformStaff: false,
  platformAdmin: null,
  bootstrapLocked: true,
  canBootstrapOwner: false,
};

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  memberships: UserMembershipPointer[];
  activeCompany: Company | null;
  activeMember: CompanyMember | null;
  isSuperAdmin: boolean;
  effectiveRole: Role;
  loadingTenant: boolean;
  platformSession: PlatformSessionResponse;
  entitlement: EntitlementSnapshot | null;
  refreshPlatformSession: () => Promise<void>;
  refreshEntitlement: () => Promise<void>;
  refreshTenant: () => Promise<void>;
  switchCompany: (companyId: string) => Promise<void>;
  signOut: () => Promise<void>;
  reloadUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useLocale();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [memberships, setMemberships] = useState<UserMembershipPointer[]>([]);
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);
  const [activeMember, setActiveMember] = useState<CompanyMember | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loadingTenant, setLoadingTenant] = useState(false);
  const [platformSession, setPlatformSession] =
    useState<PlatformSessionResponse>(DEFAULT_PLATFORM_SESSION);
  const [entitlement, setEntitlement] = useState<EntitlementSnapshot | null>(null);

  const refreshPlatformSession = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      setPlatformSession(DEFAULT_PLATFORM_SESSION);
      return;
    }
    try {
      const sess = await fetchPlatformSession();
      setPlatformSession(sess);
    } catch {
      setPlatformSession(DEFAULT_PLATFORM_SESSION);
    }
  }, []);

  const refreshEntitlement = useCallback(async () => {
    const user = auth.currentUser;
    if (!user?.emailVerified || !activeCompany?.id) {
      setEntitlement(null);
      return;
    }
    try {
      const summary = await fetchTenantSaasSummary(activeCompany.id);
      setEntitlement(summary.entitlement);
    } catch {
      // Leave null if membership restricted or offline
    }
  }, [activeCompany?.id]);

  const loadTenantState = useCallback(
    async (user: User | null) => {
      if (!user) {
        setUserProfile(null);
        setMemberships([]);
        setActiveCompany(null);
        setActiveMember(null);
        setIsSuperAdmin(false);
        setPlatformSession(DEFAULT_PLATFORM_SESSION);
        setEntitlement(null);
        setLoadingTenant(false);
        return;
      }

      setLoadingTenant(true);
      try {
        const [profile, superAdminFlag] = await Promise.all([
          ensureUserProfile(user, locale),
          checkIsSuperAdmin(user.uid, user.email, user.emailVerified),
        ]);

        setUserProfile(profile);
        setIsSuperAdmin(superAdminFlag);

        if (!user.emailVerified) {
          setMemberships([]);
          setActiveCompany(null);
          setActiveMember(null);
          setPlatformSession(DEFAULT_PLATFORM_SESSION);
          setEntitlement(null);
          return;
        }

        const [userMemberships, platSess] = await Promise.all([
          fetchUserMemberships(user.uid),
          fetchPlatformSession().catch(() => DEFAULT_PLATFORM_SESSION),
        ]);
        setMemberships(userMemberships);
        setPlatformSession(platSess);

        const targetCompanyId =
          (profile?.activeCompanyId &&
          userMemberships.some((m) => m.companyId === profile.activeCompanyId)
            ? profile.activeCompanyId
            : userMemberships[0]?.companyId) || null;

        if (targetCompanyId) {
          const { company, member } = await fetchCompanyAndMember(targetCompanyId, user.uid);
          setActiveCompany(company);
          setActiveMember(member);
          if (company?.id && member?.status === 'active') {
            fetchTenantSaasSummary(company.id)
              .then((s) => setEntitlement(s.entitlement))
              .catch(() => setEntitlement(null));
          } else {
            setEntitlement(null);
          }
        } else {
          setActiveCompany(null);
          setActiveMember(null);
          setEntitlement(null);
        }
      } finally {
        setLoadingTenant(false);
      }
    },
    [locale],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      void loadTenantState(user);
    });
    return unsubscribe;
  }, [loadTenantState]);

  // Real-time listener on caller's tenant member document & company status
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified || !activeCompany?.id) return;
    const companyId = activeCompany.id;
    const uid = firebaseUser.uid;

    const unsubMember = onSnapshot(
      doc(db, 'companies', companyId, 'members', uid),
      (snap) => {
        setActiveMember(snap.exists() ? (snap.data() as CompanyMember) : null);
      },
      () => {},
    );

    const unsubCompany = onSnapshot(
      doc(db, 'companies', companyId),
      (snap) => {
        if (snap.exists()) {
          setActiveCompany(snap.data() as Company);
        }
      },
      () => {},
    );

    return () => {
      unsubMember();
      unsubCompany();
    };
  }, [authReady, firebaseUser?.emailVerified, firebaseUser?.uid, activeCompany?.id]);

  // Refresh entitlement whenever active company changes
  useEffect(() => {
    if (firebaseUser?.emailVerified && activeCompany?.id && activeMember?.status === 'active') {
      void refreshEntitlement();
    }
  }, [firebaseUser?.emailVerified, activeCompany?.id, activeMember?.status, refreshEntitlement]);

  const refreshTenant = useCallback(async () => {
    if (firebaseUser) {
      await loadTenantState(firebaseUser);
    }
  }, [firebaseUser, loadTenantState]);

  const switchCompany = useCallback(
    async (companyId: string) => {
      if (!firebaseUser) return;
      setLoadingTenant(true);
      try {
        await updateUserActiveCompany(firebaseUser.uid, companyId);
        const { company, member } = await fetchCompanyAndMember(companyId, firebaseUser.uid);
        setActiveCompany(company);
        setActiveMember(member);
        setUserProfile((prev) => (prev ? { ...prev, activeCompanyId: companyId } : prev));
        if (company?.id && member?.status === 'active') {
          fetchTenantSaasSummary(company.id)
            .then((s) => setEntitlement(s.entitlement))
            .catch(() => setEntitlement(null));
        } else {
          setEntitlement(null);
        }
      } finally {
        setLoadingTenant(false);
      }
    },
    [firebaseUser],
  );

  const reloadUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);
    await loadTenantState(updatedUser);
  }, [loadTenantState]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const effectiveRole: Role = activeMember?.role ?? (isSuperAdmin ? 'super_admin' : 'employee');

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        userProfile,
        memberships,
        activeCompany,
        activeMember,
        isSuperAdmin,
        effectiveRole,
        loadingTenant,
        platformSession,
        entitlement,
        refreshPlatformSession,
        refreshEntitlement,
        refreshTenant,
        switchCompany,
        signOut,
        reloadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
