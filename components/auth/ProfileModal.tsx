import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../ThemeContext';

const ROLE_LABELS: Record<string, string> = {
  student: 'Student',
  teacher: 'Teacher',
  school_admin: 'School Admin',
  super_admin: 'Super Admin',
};

const formatTokenCount = (n: number): string => n.toLocaleString();

const ProfileModal: React.FC = () => {
  const {
    user,
    profile,
    quota,
    plans,
    hardwareRestrictionNote,
    classroomStatus,
    isProfileModalOpen,
    closeProfileModal,
    refreshProfile,
    refreshQuota,
    resendVerificationEmail,
    signOut,
  } = useAuth();
  const { theme } = useTheme();
  const modalRef = useRef<HTMLDivElement>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isProfileModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProfileModal();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        closeProfileModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileModalOpen, closeProfileModal]);

  if (!isProfileModalOpen || !user) return null;

  const isDark = theme === 'dark';
  const currentPlan = profile?.plan || quota?.plan || 'explorer';
  const roleLabel = ROLE_LABELS[profile?.role || 'student'] || 'Student';

  const usedTokens = quota?.usedTokens ?? profile?.usage?.aiTokensUsed ?? 0;
  const tokenLimit = quota?.tokenLimit ?? 25000;
  const tokenPercent = Math.min(100, tokenLimit > 0 ? Math.round((usedTokens / tokenLimit) * 100) : 0);

  const usedRequests = quota?.usedRequests ?? profile?.usage?.aiRequestsUsed ?? 0;
  const requestLimit = quota?.requestLimit ?? 60;

  const projectCount = profile?.projectCount ?? 0;
  const projectLimit = profile?.projectLimit ?? 5;

  const compilesUsed = quota?.compilesUsed ?? profile?.usage?.compileJobsUsed ?? 0;
  const compileLimit = quota?.compileLimit ?? 40;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshProfile(), refreshQuota()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleResend = async () => {
    try {
      await resendVerificationEmail();
      setVerificationMsg('Verification email sent! Check your inbox.');
    } catch {
      setVerificationMsg('Could not resend verification email right now.');
    }
  };

  const barColor =
    tokenPercent >= 95 ? 'bg-red-500' : tokenPercent >= 75 ? 'bg-amber-500' : 'bg-cyan-500';

  const displayInitial = (profile?.displayName || user.displayName || user.email || 'U')
    .charAt(0)
    .toUpperCase();

  return (
    <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        ref={modalRef}
        className={`rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border overflow-hidden ${
          isDark
            ? 'bg-gray-800 border-gray-700 text-gray-100'
            : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between gap-4 shrink-0 ${
            isDark ? 'border-gray-700 bg-gray-800/90' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || user.email || 'User avatar'}
                className="w-11 h-11 rounded-full object-cover border border-cyan-500/40 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center text-lg shrink-0">
                {displayInitial}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold truncate">
                  {profile?.displayName || user.displayName || 'AI Proto School Maker'}
                </h2>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 dark:bg-cyan-900/60 text-cyan-800 dark:text-cyan-200">
                  {roleLabel}
                </span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full uppercase bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200">
                  {currentPlan}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs mt-0.5">
                <span className={`truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {user.email}
                </span>
                {user.emailVerified ? (
                  <span className="text-green-600 dark:text-green-400 font-medium">• Verified</span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">• Unverified</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50 ${
                isDark
                  ? 'border-gray-600 hover:bg-gray-700 text-gray-200'
                  : 'border-gray-300 hover:bg-gray-100 text-gray-700'
              }`}
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              onClick={signOut}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"
            >
              Sign Out
            </button>
            <button
              onClick={closeProfileModal}
              className={`p-1.5 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-200 text-gray-500'
              }`}
              aria-label="Close profile modal"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {!user.emailVerified && (
            <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 flex items-center justify-between gap-3 flex-wrap">
              <div className="text-xs text-amber-900 dark:text-amber-200">
                <p className="font-semibold">Verify your email to enable AI generation and cloud saves.</p>
                {verificationMsg && <p className="mt-0.5 text-green-700 dark:text-green-300">{verificationMsg}</p>}
              </div>
              <button
                onClick={handleResend}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-600 hover:bg-amber-700 text-white transition-colors"
              >
                Resend Email
              </button>
            </div>
          )}

          {/* Monthly Quota & Usage */}
          <section
            className={`p-4 rounded-xl border ${
              isDark ? 'bg-gray-900/60 border-gray-700' : 'bg-gray-50 border-gray-200'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Monthly Usage &amp; Quota
              </h3>
              {quota?.resetsAt && (
                <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Resets {new Date(quota.resetsAt).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="mb-4">
              <div className="flex justify-between text-sm font-medium mb-1.5">
                <span>Monthly AI Tokens ({currentPlan})</span>
                <span className="font-mono">
                  {formatTokenCount(usedTokens)} / {formatTokenCount(tokenLimit)} tokens ({tokenPercent}%)
                </span>
              </div>
              <div className={`w-full h-3 rounded-full overflow-hidden ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                <div
                  className={`h-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${tokenPercent}%` }}
                  role="progressbar"
                  aria-valuenow={usedTokens}
                  aria-valuemin={0}
                  aria-valuemax={tokenLimit}
                />
              </div>
              {tokenPercent >= 100 && (
                <p className="text-xs text-red-500 mt-1.5 font-medium">
                  Monthly AI token limit reached. Upgrade your plan or wait until your next monthly reset.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                className={`p-3 rounded-lg border ${
                  isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Saved Projects</p>
                <p className="text-lg font-bold font-mono mt-0.5">
                  {projectCount} / {projectLimit}
                </p>
              </div>
              <div
                className={`p-3 rounded-lg border ${
                  isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>AI Requests</p>
                <p className="text-lg font-bold font-mono mt-0.5">
                  {usedRequests} / {requestLimit}
                </p>
              </div>
              <div
                className={`p-3 rounded-lg border ${
                  isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Cloud Compiles</p>
                <p className="text-lg font-bold font-mono mt-0.5">
                  {compilesUsed} / {compileLimit}
                </p>
              </div>
            </div>
          </section>

          {/* Google Classroom Placeholder Card */}
          <section
            className={`p-4 rounded-xl border ${
              isDark ? 'bg-gray-900/60 border-gray-700' : 'bg-gray-50 border-gray-200'
            }`}
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-1 max-w-lg">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                    GC
                  </span>
                  <h3 className="text-sm font-bold">Google Classroom Integration</h3>
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
                    Coming Soon (Placeholder)
                  </span>
                </div>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {classroomStatus?.message ||
                    'Classroom roster import, assignment distribution, and automated hardware lab grade sync will arrive in a future release.'}
                </p>
              </div>
              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Google Classroom integration is coming in a future release"
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-not-allowed opacity-60 shrink-0 ${
                  isDark
                    ? 'bg-gray-800 border-gray-600 text-gray-400'
                    : 'bg-gray-200 border-gray-300 text-gray-500'
                }`}
              >
                Connect Google Classroom
              </button>
            </div>
          </section>

          {/* Plan Comparison Matrix */}
          <section className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Plan Comparison Matrix
              </h3>
            </div>
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
              <table className="w-full text-left text-xs">
                <thead className={isDark ? 'bg-gray-900 text-gray-300' : 'bg-gray-100 text-gray-700'}>
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Plan</th>
                    <th className="py-2.5 px-3 font-semibold">Monthly AI Tokens</th>
                    <th className="py-2.5 px-3 font-semibold">AI Requests</th>
                    <th className="py-2.5 px-3 font-semibold">Projects</th>
                    <th className="py-2.5 px-3 font-semibold">Compiles</th>
                    <th className="py-2.5 px-3 font-semibold">Highlights</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {plans.map((p) => {
                    const isCurrent = p.plan === currentPlan;
                    return (
                      <tr
                        key={p.plan}
                        className={
                          isCurrent
                            ? isDark
                              ? 'bg-cyan-900/25'
                              : 'bg-cyan-50/80'
                            : isDark
                            ? 'bg-gray-800/40'
                            : 'bg-white'
                        }
                      >
                        <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>{p.label || p.plan}</span>
                            {isCurrent && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-cyan-600 text-white font-bold">
                                Current
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold whitespace-nowrap">
                          {formatTokenCount(p.monthlyTokens)}
                          {p.plan === 'explorer' && (
                            <span className="ml-1 text-[10px] text-cyan-600 dark:text-cyan-400 font-sans">
                              (25K cap)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono">{p.monthlyAiRequests.toLocaleString()}</td>
                        <td className="py-2.5 px-3 font-mono">{p.projectLimit}</td>
                        <td className="py-2.5 px-3 font-mono">{p.monthlyCompiles}</td>
                        <td className={`py-2.5 px-3 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                          {p.features.join(', ')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className={`text-xs italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {hardwareRestrictionNote.startsWith('Note:')
                ? hardwareRestrictionNote
                : 'Note: Per-plan board & sensor restrictions are planned for a future release — all boards/sensors are currently unlocked.'}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
