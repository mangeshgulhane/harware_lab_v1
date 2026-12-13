import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../ThemeContext';

const AuthModal: React.FC = () => {
  const {
    user,
    isFirebaseConfigured,
    isAuthModalOpen,
    authModalReason,
    authError,
    closeAuthModal,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshProfile,
    signOut,
  } = useAuth();
  const { theme } = useTheme();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        closeAuthModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const isDark = theme === 'dark';

  const handleModeSwitch = (nextMode: 'signin' | 'signup' | 'reset') => {
    setMode(nextMode);
    setInfoMessage(null);
    clearAuthError();
  };

  const handleGoogleClick = async () => {
    setSubmitting(true);
    setInfoMessage(null);
    try {
      await signInWithGoogle();
    } catch {
      // handled in AuthContext authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setInfoMessage(null);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else if (mode === 'signup') {
        await signUpWithEmail(email, password, displayName);
        setInfoMessage('Account created! A verification link has been sent to your email.');
      } else {
        await sendPasswordReset(email);
        setInfoMessage('Password reset email sent. Please check your inbox.');
      }
    } catch {
      // handled in AuthContext authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setSubmitting(true);
    setInfoMessage(null);
    try {
      await resendVerificationEmail();
      setInfoMessage('Verification email resent. Check your inbox and spam folder.');
    } catch {
      // handled in AuthContext authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshVerification = async () => {
    setSubmitting(true);
    setInfoMessage(null);
    try {
      await refreshProfile();
      setInfoMessage('Checked verification status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        ref={modalRef}
        className={`rounded-xl shadow-2xl w-full max-w-md border overflow-hidden ${
          isDark
            ? 'bg-gray-800 border-gray-700 text-gray-100'
            : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        <div
          className={`px-6 py-4 border-b flex items-center justify-between ${
            isDark ? 'border-gray-700 bg-gray-800/80' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <div>
            <h2 className="text-xl font-bold">
              {!isFirebaseConfigured
                ? 'Firebase Auth Setup Required'
                : user && !user.emailVerified
                ? 'Verify Your Email'
                : mode === 'signup'
                ? 'Create Account'
                : mode === 'reset'
                ? 'Reset Password'
                : 'Sign In to AI Proto School'}
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Explorer free tier includes 25,000 monthly AI tokens &amp; 5 saved projects
            </p>
          </div>
          <button
            onClick={closeAuthModal}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-200 text-gray-500'
            }`}
            aria-label="Close authentication modal"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          {authModalReason && (
            <div className="p-3 rounded-lg text-sm bg-cyan-50 dark:bg-cyan-900/30 border border-cyan-200 dark:border-cyan-700 text-cyan-800 dark:text-cyan-200">
              {authModalReason}
            </div>
          )}

          {!isFirebaseConfigured ? (
            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 text-amber-900 dark:text-amber-200">
                <p className="font-semibold mb-1">Firebase client keys are not configured yet</p>
                <p className="text-xs leading-relaxed">
                  Add your Firebase Web App credentials to <code className="font-mono font-semibold">.env.local</code> (using{' '}
                  <code className="font-mono font-semibold">.env.example</code> as a template) and restart the Vite dev server:
                </p>
              </div>
              <pre
                className={`p-3 rounded-lg text-xs font-mono overflow-x-auto border ${
                  isDark
                    ? 'bg-gray-900 border-gray-700 text-cyan-300'
                    : 'bg-gray-100 border-gray-200 text-gray-800'
                }`}
              >
{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
# Optional local emulator:
# VITE_FIREBASE_AUTH_EMULATOR_URL=http://localhost:9099`}
              </pre>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Local <strong>Sandbox</strong> circuit building and <strong>Academy</strong> lessons continue to work without signing in.
              </p>
              <button
                onClick={closeAuthModal}
                className="w-full py-2 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-semibold text-sm transition-colors"
              >
                Continue Browsing Sandbox
              </button>
            </div>
          ) : user && !user.emailVerified ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-sm">
                <p className="font-semibold">Email verification pending</p>
                <p className="text-xs mt-1">
                  We sent a verification link to <span className="font-semibold">{user.email}</span>. Verify your email to unlock AI generation and cloud project saves.
                </p>
              </div>
              {infoMessage && (
                <div className="p-3 rounded-lg text-xs bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 text-green-800 dark:text-green-200">
                  {infoMessage}
                </div>
              )}
              {authError && (
                <div className="p-3 rounded-lg text-xs bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-200">
                  {authError}
                </div>
              )}
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleRefreshVerification}
                  disabled={submitting}
                  className="w-full py-2 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Checking...' : "I've Verified — Refresh Status"}
                </button>
                <button
                  onClick={handleResendVerification}
                  disabled={submitting}
                  className={`w-full py-2 px-4 rounded-lg font-semibold text-sm border transition-colors disabled:opacity-50 ${
                    isDark
                      ? 'border-gray-600 hover:bg-gray-700 text-gray-200'
                      : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  Resend Verification Email
                </button>
                <button
                  onClick={signOut}
                  className="w-full py-2 px-4 rounded-lg text-xs font-medium text-red-500 hover:underline"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={submitting}
                className={`w-full py-2.5 px-4 rounded-lg border font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 ${
                  isDark
                    ? 'bg-gray-700 hover:bg-gray-600 border-gray-600 text-white'
                    : 'bg-white hover:bg-gray-50 border-gray-300 text-gray-800 shadow-sm'
                }`}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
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
                Continue with Google
              </button>

              <div className="relative flex py-1 items-center">
                <div className={`flex-grow border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`} />
                <span className={`flex-shrink mx-3 text-xs uppercase ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  or with email
                </span>
                <div className={`flex-grow border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`} />
              </div>

              <div className={`flex rounded-lg p-1 text-xs font-semibold ${isDark ? 'bg-gray-900' : 'bg-gray-100'}`}>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signin')}
                  className={`flex-1 py-1.5 rounded-md transition-colors ${
                    mode === 'signin'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : isDark
                      ? 'text-gray-400 hover:text-gray-200'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signup')}
                  className={`flex-1 py-1.5 rounded-md transition-colors ${
                    mode === 'signup'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : isDark
                      ? 'text-gray-400 hover:text-gray-200'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('reset')}
                  className={`flex-1 py-1.5 rounded-md transition-colors ${
                    mode === 'reset'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : isDark
                      ? 'text-gray-400 hover:text-gray-200'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Reset
                </button>
              </div>

              {infoMessage && (
                <div className="p-3 rounded-lg text-xs bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 text-green-800 dark:text-green-200">
                  {infoMessage}
                </div>
              )}

              {authError && (
                <div className="p-3 rounded-lg text-xs bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-200">
                  {authError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Display Name (optional)
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g., Alex Maker"
                      className={`w-full px-3 py-2 border rounded-lg text-sm ${
                        isDark
                          ? 'bg-gray-900 border-gray-600 text-gray-100 focus:border-cyan-500'
                          : 'bg-white border-gray-300 text-gray-900 focus:border-cyan-500'
                      } focus:outline-none`}
                    />
                  </div>
                )}

                <div>
                  <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full px-3 py-2 border rounded-lg text-sm ${
                      isDark
                        ? 'bg-gray-900 border-gray-600 text-gray-100 focus:border-cyan-500'
                        : 'bg-white border-gray-300 text-gray-900 focus:border-cyan-500'
                    } focus:outline-none`}
                  />
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full px-3 py-2 border rounded-lg text-sm ${
                        isDark
                          ? 'bg-gray-900 border-gray-600 text-gray-100 focus:border-cyan-500'
                          : 'bg-white border-gray-300 text-gray-900 focus:border-cyan-500'
                      } focus:outline-none`}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signin'
                    ? 'Sign In'
                    : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Password Reset Email'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
