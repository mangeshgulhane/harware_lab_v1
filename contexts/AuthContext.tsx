import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut as firebaseSignOut,
  updateProfile,
  GoogleAuthProvider,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import {
  bootstrapAuth,
  fetchPlans,
  fetchQuota,
  fetchClassroomPlaceholderStatus,
  registerTokenProvider,
  registerAuthHandlers,
  type QuotaSummary,
  type ClassroomPlaceholderStatus,
} from '../services/apiService';
import type { PlanQuotaConfig, UserProfile, UserRole } from '../types';

const DEFAULT_RESTRICTION_NOTE =
  'Note: Per-plan board & sensor restrictions are planned for a future release — all boards/sensors are currently unlocked.';

const FALLBACK_PLANS: PlanQuotaConfig[] = [
  {
    plan: 'explorer',
    label: 'Explorer (Free)',
    projectLimit: 5,
    monthlyAiRequests: 60,
    monthlyTokens: 25000,
    monthlyCompiles: 40,
    features: ['Sandbox', 'Academy', 'Challenges', 'Public Community'],
    hardwareRestrictionNote: DEFAULT_RESTRICTION_NOTE,
  },
  {
    plan: 'creator',
    label: 'Creator',
    projectLimit: 50,
    monthlyAiRequests: 400,
    monthlyTokens: 1200000,
    monthlyCompiles: 300,
    features: ['Priority AI', 'All Boards', 'Private Cloud Saves'],
    hardwareRestrictionNote: DEFAULT_RESTRICTION_NOTE,
  },
  {
    plan: 'pro',
    label: 'Pro',
    projectLimit: 500,
    monthlyAiRequests: 2000,
    monthlyTokens: 6000000,
    monthlyCompiles: 1500,
    features: ['Advanced Debugging', 'Custom Board Imports'],
    hardwareRestrictionNote: DEFAULT_RESTRICTION_NOTE,
  },
  {
    plan: 'school',
    label: 'School',
    projectLimit: 200,
    monthlyAiRequests: 500,
    monthlyTokens: 1500000,
    monthlyCompiles: 400,
    features: ['Classrooms', 'Google Classroom Sync (Placeholder)', 'School Admin Logs'],
    hardwareRestrictionNote: DEFAULT_RESTRICTION_NOTE,
  },
];

const DEFAULT_CLASSROOM_PLACEHOLDER: ClassroomPlaceholderStatus = {
  status: 'placeholder',
  linked: false,
  message: 'Google Classroom integration is coming soon (placeholder).',
};

function formatFirebaseAuthError(err: unknown): string {
  const code = (err as any)?.code as string | undefined;
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  quota: QuotaSummary | null;
  plans: PlanQuotaConfig[];
  hardwareRestrictionNote: string;
  classroomStatus: ClassroomPlaceholderStatus | null;
  loading: boolean;
  authError: string | null;
  isFirebaseConfigured: boolean;
  canAccessAdmin: boolean;
  canEditCatalog: boolean;
  isAuthModalOpen: boolean;
  authModalReason: string | null;
  isProfileModalOpen: boolean;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  openProfileModal: () => void;
  closeProfileModal: () => void;
  clearAuthError: () => void;
  refreshProfile: () => Promise<void>;
  refreshQuota: () => Promise<void>;
  signInWithGoogle: (schoolDomain?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [quota, setQuota] = useState<QuotaSummary | null>(null);
  const [plans, setPlans] = useState<PlanQuotaConfig[]>(FALLBACK_PLANS);
  const [hardwareRestrictionNote, setHardwareRestrictionNote] = useState<string>(DEFAULT_RESTRICTION_NOTE);
  const [classroomStatus, setClassroomStatus] = useState<ClassroomPlaceholderStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const plansRef = useRef<PlanQuotaConfig[]>(FALLBACK_PLANS);
  plansRef.current = plans;

  const openAuthModal = useCallback((reason?: string) => {
    setAuthError(null);
    setAuthModalReason(reason || null);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const openProfileModal = useCallback(() => {
    setIsProfileModalOpen(true);
  }, []);

  const closeProfileModal = useCallback(() => {
    setIsProfileModalOpen(false);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const buildQuotaSummary = useCallback(
    (
      planName: string,
      usage?: UserProfile['usage'],
      rawQuota?: Partial<QuotaSummary>,
      resetsAt?: string
    ): QuotaSummary => {
      const planCfg = plansRef.current.find((p) => p.plan === planName) || FALLBACK_PLANS[0];
      return {
        plan: planName,
        allowed: rawQuota?.allowed ?? true,
        usedTokens: rawQuota?.usedTokens ?? usage?.aiTokensUsed ?? 0,
        tokenLimit: rawQuota?.tokenLimit ?? planCfg.monthlyTokens,
        usedRequests: rawQuota?.usedRequests ?? usage?.aiRequestsUsed ?? 0,
        requestLimit: rawQuota?.requestLimit ?? planCfg.monthlyAiRequests,
        compilesUsed: rawQuota?.compilesUsed ?? rawQuota?.compileJobsUsed ?? usage?.compileJobsUsed ?? 0,
        compileLimit: rawQuota?.compileLimit ?? planCfg.monthlyCompiles,
        resetsAt: rawQuota?.resetsAt ?? resetsAt,
      };
    },
    []
  );

  const loadBootstrapForUser = useCallback(
    async (firebaseUser: User) => {
      try {
        const data = await bootstrapAuth();
        setProfile(data.profile);
        setQuota(
          buildQuotaSummary(
            data.profile.plan || 'explorer',
            data.profile.usage,
            data.quota,
            data.quota?.resetsAt
          )
        );
        if (data.profile.googleClassroom) {
          setClassroomStatus(data.profile.googleClassroom);
        } else {
          fetchClassroomPlaceholderStatus()
            .then(setClassroomStatus)
            .catch(() => setClassroomStatus(DEFAULT_CLASSROOM_PLACEHOLDER));
        }

        // Sync fresh custom claims into client ID token if role/plan changed server-side
        try {
          const tokenResult = await firebaseUser.getIdTokenResult();
          const claimRole = tokenResult.claims.role as UserRole | undefined;
          if (data.profile.role && claimRole !== data.profile.role) {
            await firebaseUser.getIdToken(true);
          }
        } catch {
          // Ignore token claim inspection issues
        }
      } catch (err) {
        console.warn('Auth bootstrap failed (backend may be offline); using local Firebase identity.', err);
        const monthKey = new Date().toISOString().slice(0, 7);
        const fallbackProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          emailVerified: firebaseUser.emailVerified,
          role: 'student',
          plan: 'explorer',
          projectCount: 0,
          projectLimit: 5,
          usage: {
            monthKey,
            aiRequestsUsed: 0,
            aiTokensUsed: 0,
            compileJobsUsed: 0,
          },
          googleClassroom: DEFAULT_CLASSROOM_PLACEHOLDER,
        };
        setProfile((prev) => prev || fallbackProfile);
        setQuota((prev) => prev || buildQuotaSummary('explorer', fallbackProfile.usage));
        setClassroomStatus((prev) => prev || DEFAULT_CLASSROOM_PLACEHOLDER);
      }
    },
    [buildQuotaSummary]
  );

  const refreshQuota = useCallback(async () => {
    if (!auth?.currentUser) return;
    try {
      const res = await fetchQuota();
      const planName = res.plan || 'explorer';
      setQuota(
        buildQuotaSummary(
          planName,
          res.usage,
          {
            allowed: res.allowed,
            usedTokens: res.usedTokens ?? res.usage?.aiTokensUsed,
            tokenLimit: res.tokenLimit ?? res.quota?.monthlyTokens,
            usedRequests: res.usedRequests ?? res.usage?.aiRequestsUsed,
            requestLimit: res.requestLimit ?? res.quota?.monthlyAiRequests,
            compilesUsed: res.usage?.compileJobsUsed,
            compileLimit: res.quota?.monthlyCompiles,
            resetsAt: res.resetsAt,
          },
          res.resetsAt
        )
      );
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              plan: (res.plan as UserProfile['plan']) || prev.plan,
              usage: res.usage || prev.usage,
            }
          : prev
      );
    } catch (err) {
      console.warn('Could not refresh live quota:', err);
    }
  }, [buildQuotaSummary]);

  const refreshProfile = useCallback(async () => {
    const current = auth?.currentUser;
    if (!current) return;
    try {
      await current.reload();
      await current.getIdToken(true);
      setUser(auth?.currentUser || current);
      await loadBootstrapForUser(auth?.currentUser || current);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    }
  }, [loadBootstrapForUser]);

  // Fetch public plans matrix once on mount
  useEffect(() => {
    let active = true;
    fetchPlans()
      .then((res) => {
        if (!active) return;
        if (res.plans.length > 0) {
          setPlans(res.plans);
        }
        if (res.hardwareRestrictionNote) {
          setHardwareRestrictionNote(res.hardwareRestrictionNote);
        }
      })
      .catch(() => {
        // Keep fallback plans silently if backend is offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Register token provider & auth handlers with apiService
  useEffect(() => {
    registerTokenProvider(async (forceRefresh = false) => {
      const current = auth?.currentUser;
      if (!current) return null;
      return current.getIdToken(forceRefresh);
    });

    registerAuthHandlers({
      onUnauthorized: () => {
        openAuthModal('Please sign in to use AI generation, cloud project saves, and admin features.');
      },
      onEmailNotVerified: () => {
        openAuthModal('Please verify your email address before using AI or cloud save features.');
      },
      onQuotaUpdated: (partialQuota) => {
        if (partialQuota) {
          setQuota((prev) => {
            const base = prev || buildQuotaSummary(partialQuota.plan || 'explorer');
            return {
              ...base,
              ...partialQuota,
            };
          });
        }
        if (auth?.currentUser) {
          void refreshQuota();
        }
      },
    });

    return () => {
      registerTokenProvider(null);
      registerAuthHandlers({});
    };
  }, [buildQuotaSummary, openAuthModal, refreshQuota]);

  // Subscribe to Firebase auth state
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setQuota(null);
        setClassroomStatus(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      await loadBootstrapForUser(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadBootstrapForUser]);

  const signInWithGoogle = useCallback(
    async (schoolDomain?: string) => {
      if (!auth || !googleProvider) {
        setAuthError('Firebase Authentication is not configured.');
        return;
      }
      setAuthError(null);
      try {
        const provider = schoolDomain
          ? (() => {
              const p = new GoogleAuthProvider();
              p.setCustomParameters({ prompt: 'select_account', hd: schoolDomain });
              return p;
            })()
          : googleProvider;
        await signInWithPopup(auth, provider);
        closeAuthModal();
      } catch (err) {
        setAuthError(formatFirebaseAuthError(err));
        throw err;
      }
    },
    [closeAuthModal]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!auth) {
        setAuthError('Firebase Authentication is not configured.');
        return;
      }
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user.emailVerified) {
          closeAuthModal();
        }
      } catch (err) {
        setAuthError(formatFirebaseAuthError(err));
        throw err;
      }
    },
    [closeAuthModal]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      if (!auth) {
        setAuthError('Firebase Authentication is not configured.');
        return;
      }
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName?.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim() });
        }
        await sendEmailVerification(cred.user);
      } catch (err) {
        setAuthError(formatFirebaseAuthError(err));
        throw err;
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!auth) {
      setAuthError('Firebase Authentication is not configured.');
      return;
    }
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      throw err;
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth?.currentUser) {
      setAuthError('No signed-in user found.');
      return;
    }
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!auth) return;
    setAuthError(null);
    await firebaseSignOut(auth);
    setProfile(null);
    setQuota(null);
    setClassroomStatus(null);
    setIsProfileModalOpen(false);
  }, []);

  const canAccessAdmin = useMemo(
    () => profile?.role === 'school_admin' || profile?.role === 'super_admin',
    [profile?.role]
  );

  const canEditCatalog = useMemo(
    () => profile?.role === 'super_admin',
    [profile?.role]
  );

  const value: AuthContextValue = {
    user,
    profile,
    quota,
    plans,
    hardwareRestrictionNote,
    classroomStatus,
    loading,
    authError,
    isFirebaseConfigured,
    canAccessAdmin,
    canEditCatalog,
    isAuthModalOpen,
    authModalReason,
    isProfileModalOpen,
    openAuthModal,
    closeAuthModal,
    openProfileModal,
    closeProfileModal,
    clearAuthError,
    refreshProfile,
    refreshQuota,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
