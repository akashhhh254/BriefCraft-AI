import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'signin' | 'signup';
  onClose: () => void;
  onSuccess?: () => void;
}

export function GoogleLogoSvg() {
  return (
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
  );
}

export function AuthModal({
  open,
  initialMode = 'signin',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const {
    user,
    isVerified,
    authBusy,
    authError,
    emailProviderDisabledNotice,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    refreshUserVerification,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogle = async () => {
    clearAuthError();
    setNotice(null);
    const u = await signInWithGoogle();
    if (u) {
      onSuccess?.();
      onClose();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setNotice(null);
    if (mode === 'signin') {
      const u = await signInWithEmail(email, password);
      if (u && u.emailVerified) {
        onSuccess?.();
        onClose();
      } else if (u && !u.emailVerified) {
        setNotice(
          'Signed in! Check your inbox and verify your email address to enable Cloud Firestore sync.'
        );
      }
    } else {
      const u = await signUpWithEmail(name, email, password);
      if (u) {
        setNotice(
          'Account created. We sent a verification link to your email — verify it to unlock Cloud Firestore sync.'
        );
      }
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              {user && !isVerified
                ? 'Verify Your Email'
                : mode === 'signin'
                ? 'Sign in to BriefReady'
                : 'Create your BriefReady account'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sync project briefs, versions, and exports securely across devices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="rounded-md p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {user && !isVerified ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200">
                <p className="font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  Email verification required for cloud sync
                </p>
                <p className="mt-1.5 text-xs leading-relaxed">
                  We sent a verification link to <strong>{user.email}</strong>. Click the link in
                  your inbox, then click <strong>I Verified — Continue</strong> below.
                </p>
              </div>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    const verified = await refreshUserVerification();
                    if (verified) {
                      onSuccess?.();
                      onClose();
                    } else {
                      setNotice('Email is not verified yet. Please click the verification link sent to your inbox.');
                    }
                  }}
                  className="br-btn-primary w-full py-2.5 text-sm"
                >
                  {authBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  <span>I Verified — Continue</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    await resendVerificationEmail();
                    setNotice(`Verification link re-sent to ${user.email}.`);
                  }}
                  className="br-btn-secondary w-full py-2 text-sm"
                >
                  <span>Resend Verification Email</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={logout}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 py-1 cursor-pointer"
                >
                  Sign out and use Google Sign-In instead
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogle}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                {authBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleLogoSvg />}
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center">
                <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  or with email
                </span>
                <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
              </div>

              <div className="grid grid-cols-2 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    clearAuthError();
                    setNotice(null);
                  }}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    clearAuthError();
                    setNotice(null);
                  }}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label className="br-label" htmlFor="auth-name">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Morgan"
                        className="br-input pl-9"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="br-label" htmlFor="auth-email">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="br-input pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="br-label" htmlFor="auth-password">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="br-input pl-9"
                    />
                  </div>
                </div>

                {authError && (
                  <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-200 space-y-1.5">
                    <p className="flex items-start gap-2 font-medium leading-relaxed">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </p>
                    {emailProviderDisabledNotice && (
                      <p className="pl-6 text-[11px] text-red-700 dark:text-red-300">
                        Console Path: Firebase Console -&gt; Authentication -&gt; Sign-in method -&gt; Add new provider -&gt; Email/Password -&gt; Enable.
                      </p>
                    )}
                  </div>
                )}

                {notice && (
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{notice}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="br-btn-primary w-full py-2.5 text-sm"
                >
                  {authBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{mode === 'signin' ? 'Sign In with Email' : 'Create Account'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
