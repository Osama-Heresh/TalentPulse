import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Globe,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { auth } from '@/src/lib/firebase';
import { useLocale } from '@/src/contexts/LocaleContext';
import { useAuth } from '@/src/contexts/AuthContext';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';

type AuthMode = 'login' | 'register' | 'forgot';

function mapAuthError(err: unknown): { code: string; message: string } {
  const raw = err as { code?: string; message?: string };
  const code = raw?.code || 'unknown';
  switch (code) {
    case 'auth/operation-not-allowed':
      return { code, message: 'Email/Password sign-in is not enabled in Firebase Console yet.' };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { code, message: 'Invalid email or password.' };
    case 'auth/email-already-in-use':
      return { code, message: 'An account with this email already exists.' };
    case 'auth/weak-password':
      return { code, message: 'Password should be at least 6 characters.' };
    case 'auth/popup-closed-by-user':
      return { code, message: 'Google sign-in popup was closed before completion.' };
    case 'auth/too-many-requests':
      return { code, message: 'Too many attempts. Please wait a moment and try again.' };
    default:
      return { code, message: raw?.message || 'Authentication failed. Please try again.' };
  }
}

export function BrandMark({ light = false }: { light?: boolean }) {
  const { locale, t } = useLocale();
  return (
    <div className="flex items-center gap-3 shrink-0">
      <div
        className={`h-9 w-9 rounded-lg flex items-center justify-center font-bold text-sm tracking-tight ${
          light ? 'bg-[#168B74] text-white' : 'bg-[#102B46] text-white'
        }`}
      >
        TP
      </div>
      <div className="flex flex-col">
        <span
          className={`text-base font-bold leading-none whitespace-nowrap ${
            light ? 'text-white' : 'text-[#102B46]'
          }`}
        >
          {t.brand.name}
          <span className="mx-1.5 opacity-40 font-normal">·</span>
          <span className="font-semibold text-sm opacity-85">
            {locale === 'en' ? t.brand.nameAr : t.brand.nameAr}
          </span>
        </span>
        <span
          className={`text-[11px] mt-1 whitespace-nowrap ${
            light ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          {t.brand.subtitle}
        </span>
      </div>
    </div>
  );
}

export function EmailVerificationGate() {
  const { t, toggleLocale, locale } = useLocale();
  const { firebaseUser, reloadUser, signOut } = useAuth();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    if (!firebaseUser) return;
    setResending(true);
    try {
      await sendEmailVerification(firebaseUser);
      toast.success(t.auth.verifySentToast);
    } catch (err) {
      toast.error(mapAuthError(err).message);
    } finally {
      setResending(false);
    }
  };

  const handleCheck = async () => {
    setChecking(true);
    try {
      await reloadUser();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <BrandMark />
        <Button variant="outline" size="sm" onClick={toggleLocale}>
          <Globe className="h-4 w-4" />
          {locale === 'en' ? t.common.arabic : t.common.english}
        </Button>
      </header>

      <main className="max-w-md w-full mx-auto my-auto rounded-xl border border-slate-200 bg-white p-8">
        <div className="h-11 w-11 rounded-lg bg-[#ECFDF8] text-[#168B74] flex items-center justify-center mb-5">
          <Mail className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-semibold text-[#102B46] mb-2">{t.auth.verifyTitle}</h1>
        <p className="text-sm text-slate-600 mb-4 leading-relaxed">{t.auth.verifySubtitle}</p>
        <p className="text-xs font-mono bg-slate-100 border border-slate-200 rounded-md px-3 py-2 text-slate-700 mb-6">
          {firebaseUser?.email}
        </p>

        <div className="flex flex-col gap-3">
          <Button variant="accent" onClick={handleCheck} disabled={checking}>
            <CheckCircle2 className="h-4 w-4" />
            {checking ? t.common.loading : t.auth.verifyCheck}
          </Button>
          <Button variant="outline" onClick={handleResend} disabled={resending}>
            {t.auth.verifyResend}
          </Button>
          <Button variant="ghost" onClick={signOut} className="text-slate-500">
            {t.common.signOut}
          </Button>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-slate-500">
        {t.brand.tagline}
      </footer>
    </div>
  );
}

export function AuthScreens() {
  const { locale, toggleLocale, t } = useLocale();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showEmailProviderHint, setShowEmailProviderHint] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const resetMessages = () => {
    setErrorMsg(null);
    setShowEmailProviderHint(false);
    setResetSent(false);
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setSubmitting(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const mapped = mapAuthError(err);
      setErrorMsg(mapped.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (mode === 'register') {
      if (password.length < 8) {
        setErrorMsg(t.auth.passwordMinLength);
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg(t.auth.passwordMismatch);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        await sendEmailVerification(cred.user);
        toast.success(t.auth.verifySentToast);
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setResetSent(true);
      }
    } catch (err) {
      const mapped = mapAuthError(err);
      if (mapped.code === 'auth/operation-not-allowed') {
        setShowEmailProviderHint(true);
      } else {
        setErrorMsg(mapped.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      {/* Brand & Governance Showcase Panel */}
      <aside className="lg:col-span-5 bg-[#102B46] text-white p-8 lg:p-12 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-4">
          <BrandMark light />
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5" />
            {locale === 'en' ? t.common.arabic : t.common.english}
          </button>
        </div>

        <div className="my-12 max-w-md">
          <h1 className="text-2xl lg:text-3xl font-bold leading-tight text-balance mb-4">
            {t.auth.heroHeadline}
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed mb-8">{t.auth.heroBody}</p>

          <div className="space-y-4 border-t border-white/15 pt-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#1AA68B] shrink-0 mt-0.5" />
              <p className="text-sm text-slate-200 leading-snug">{t.auth.heroPillar1}</p>
            </div>
            <div className="flex items-start gap-3">
              <Globe className="h-5 w-5 text-[#1AA68B] shrink-0 mt-0.5" />
              <p className="text-sm text-slate-200 leading-snug">{t.auth.heroPillar2}</p>
            </div>
            <div className="flex items-start gap-3">
              <Building2 className="h-5 w-5 text-[#1AA68B] shrink-0 mt-0.5" />
              <p className="text-sm text-slate-200 leading-snug">{t.auth.heroPillar3}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/15 pt-5">
          <p className="text-xs text-slate-300 leading-relaxed">{t.auth.supportedSectors}</p>
        </div>
      </aside>

      {/* Interactive Auth Form Panel */}
      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#102B46]">
              {mode === 'login' && t.auth.loginTitle}
              {mode === 'register' && t.auth.registerTitle}
              {mode === 'forgot' && t.auth.forgotTitle}
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              {mode === 'login' && t.auth.loginSubtitle}
              {mode === 'register' && t.auth.registerSubtitle}
              {mode === 'forgot' && t.auth.forgotSubtitle}
            </p>
          </div>

          {mode !== 'forgot' && (
            <>
              <Button
                type="button"
                variant="outline"
                className="w-full h-11 font-medium border-slate-300 text-[#102B46] hover:bg-slate-50"
                onClick={handleGoogleSignIn}
                disabled={submitting}
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {t.auth.googleContinue}
              </Button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-slate-500">{t.auth.orEmail}</span>
                </div>
              </div>
            </>
          )}

          {showEmailProviderHint && (
            <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <div className="flex items-start gap-2.5">
                <KeyRound className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">{t.auth.emailProviderNoticeTitle}</p>
                  <p className="leading-relaxed text-amber-800">{t.auth.emailProviderNoticeBody}</p>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resetSent && mode === 'forgot' && (
            <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <p className="font-semibold mb-1">{t.auth.resetSentTitle}</p>
              <p>{t.auth.resetSentBody}</p>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <Label htmlFor="fullName">{t.auth.fullName}</Label>
                <div className="relative">
                  <UserCheck className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
                  <Input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="ps-9"
                    maxLength={120}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="workEmail">{t.auth.workEmail}</Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
                <Input
                  id="workEmail"
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="ps-9"
                  placeholder="name@company.com"
                  maxLength={160}
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">{t.auth.password}</Label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setMode('forgot');
                      }}
                      className="text-xs font-medium text-[#168B74] hover:underline cursor-pointer"
                    >
                      {t.auth.forgotPasswordLink}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
                  <Input
                    id="password"
                    type="password"
                    required
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="ps-9"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">{t.auth.confirmPassword}</Label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    required
                    dir="ltr"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="ps-9"
                  />
                </div>
              </div>
            )}

            <Button type="submit" variant="accent" className="w-full h-11" disabled={submitting}>
              {submitting
                ? t.common.loading
                : mode === 'login'
                  ? t.auth.signInBtn
                  : mode === 'register'
                    ? t.auth.createAccountBtn
                    : t.auth.sendResetBtn}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 text-center text-xs text-slate-600">
            {mode === 'login' && (
              <span>
                {t.auth.noAccountPrompt}{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setMode('register');
                  }}
                  className="font-semibold text-[#102B46] hover:text-[#168B74] underline-offset-4 hover:underline cursor-pointer"
                >
                  {t.auth.registerLink}
                </button>
              </span>
            )}
            {mode === 'register' && (
              <span>
                {t.auth.haveAccountPrompt}{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setMode('login');
                  }}
                  className="font-semibold text-[#102B46] hover:text-[#168B74] underline-offset-4 hover:underline cursor-pointer"
                >
                  {t.auth.loginLink}
                </button>
              </span>
            )}
            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setMode('login');
                }}
                className="font-semibold text-[#102B46] hover:text-[#168B74] underline-offset-4 hover:underline cursor-pointer"
              >
                {t.auth.backToLogin}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
