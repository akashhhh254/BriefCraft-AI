import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  HelpCircle,
  LogIn,
  LogOut,
  MailCheck,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  REPORT_TYPE_META,
  type LanguageOption,
  type ProjectRecord,
  type ReportTemplate,
  type ReportType,
  type UserSettings,
} from '../types/briefready';

export type SettingsSectionId =
  | 'profile'
  | 'account'
  | 'appearance'
  | 'language'
  | 'preferences'
  | 'help';

interface SettingsViewProps {
  settings: UserSettings;
  projects: ProjectRecord[];
  aiConfigured: boolean | null;
  pdfEngine: string | null;
  activeSection?: SettingsSectionId;
  onUpdateSettings: (next: UserSettings) => void;
  onOpenAuthModal: () => void;
  onClearHistory: () => void;
}

export function SettingsView({
  settings,
  projects,
  aiConfigured,
  pdfEngine,
  activeSection = 'preferences',
  onUpdateSettings,
  onOpenAuthModal,
  onClearHistory,
}: SettingsViewProps) {
  const { user, isVerified, resendVerificationEmail, refreshUserVerification, logout } = useAuth();
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [isSendingVerify, setIsSendingVerify] = useState(false);

  const handleBackupJson = () => {
    const blob = new Blob([JSON.stringify({ settings, projects }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `briefready-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const sectionHighlight = (id: SettingsSectionId) =>
    activeSection === id
      ? 'border-[#2447A8] dark:border-blue-500 ring-1 ring-[#2447A8]/20 dark:ring-blue-500/20'
      : 'border-slate-200 dark:border-slate-800';

  const handleResendVerification = async () => {
    setIsSendingVerify(true);
    setVerifyMsg(null);
    try {
      await resendVerificationEmail();
      setVerifyMsg('Verification email sent. Check your inbox and spam folder.');
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Unable to send verification email.');
    } finally {
      setIsSendingVerify(false);
    }
  };

  const handleRefreshVerify = async () => {
    const ok = await refreshUserVerification();
    setVerifyMsg(
      ok
        ? 'Email verified! Cloud Firestore sync is now active.'
        : 'Email still unverified. Click the verification link in your email first.'
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Manage your profile, Firebase cloud account, Light/Dark theme, output language, and
          Document Studio defaults.
        </p>
      </div>

      {/* Profile Section */}
      <section className={`br-card p-6 space-y-4 ${sectionHighlight('profile')}`}>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Author &amp; Team Profile
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="settings-display-name" className="br-label">
              Display Name
            </label>
            <input
              id="settings-display-name"
              type="text"
              value={settings.displayName}
              onChange={(e) => onUpdateSettings({ ...settings, displayName: e.target.value })}
              className="br-input"
            />
          </div>
          <div>
            <label htmlFor="settings-organization" className="br-label">
              Organization / Team
            </label>
            <input
              id="settings-organization"
              type="text"
              value={settings.organization}
              onChange={(e) => onUpdateSettings({ ...settings, organization: e.target.value })}
              className="br-input"
            />
          </div>
          <div>
            <label htmlFor="settings-role" className="br-label">
              Role Title
            </label>
            <input
              id="settings-role"
              type="text"
              value={settings.roleTitle}
              onChange={(e) => onUpdateSettings({ ...settings, roleTitle: e.target.value })}
              className="br-input"
            />
          </div>
        </div>
      </section>

      {/* Account & Cloud Sync */}
      <section className={`br-card p-6 space-y-4 ${sectionHighlight('account')}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[#2447A8] dark:text-blue-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Account &amp; Cloud Firestore Sync
            </h2>
          </div>
          {user && isVerified && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Cloud Sync Active
            </span>
          )}
        </div>

        {user ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {user.displayName || settings.displayName}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{user.email}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isVerified
                  ? 'Verified account — projects, versions, exports, and shared links sync automatically to Cloud Firestore.'
                  : 'Email verification required before Cloud Firestore writes are enabled.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isVerified && (
                <>
                  <button
                    type="button"
                    disabled={isSendingVerify}
                    onClick={handleResendVerification}
                    className="br-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <MailCheck className="h-3.5 w-3.5" />
                    <span>Resend Email</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRefreshVerify}
                    className="br-btn-primary px-3 py-1.5 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Check Verified</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Not signed in to Cloud Workspace
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Sign in with Google or Email/Password to persist your analyses, version snapshots,
                and shareable client briefs across devices.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="br-btn-primary px-4 py-2 text-xs shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          </div>
        )}

        {verifyMsg && (
          <p className="text-xs font-medium text-[#2447A8] dark:text-blue-400">{verifyMsg}</p>
        )}
      </section>

      {/* Appearance & Theme */}
      <section className={`br-card p-6 space-y-4 ${sectionHighlight('appearance')}`}>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Appearance &amp; Theme
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Switch between clean daylight enterprise contrast and low-glare dark workspace mode. A4
          Document Studio sheets remain white paper for print accuracy.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
            className={`rounded-xl border p-4 text-left transition-all cursor-pointer flex items-start gap-3 ${
              settings.theme === 'light'
                ? 'border-[#2447A8] bg-[#EEF3FF]/60 ring-2 ring-[#2447A8]/15'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            <div className="h-9 w-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0">
              <Sun className="h-4 w-4 text-amber-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Light Mode</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Crisp white surfaces with deep slate typography for daylight review.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
            className={`rounded-xl border p-4 text-left transition-all cursor-pointer flex items-start gap-3 ${
              settings.theme === 'dark'
                ? 'border-[#3B66DF] bg-blue-950/35 ring-2 ring-blue-500/20'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            <div className="h-9 w-9 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center shrink-0">
              <Moon className="h-4 w-4 text-blue-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Dark Mode</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Deep navy slate interface tuned for comfortable extended sessions.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Language & Localization */}
      <section className={`br-card p-6 space-y-4 ${sectionHighlight('language')}`}>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Language &amp; Localization
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-language" className="br-label">
              Preferred Output Language
            </label>
            <select
              id="settings-language"
              value={settings.preferredLanguage}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  preferredLanguage: e.target.value as LanguageOption,
                })
              }
              className="br-input"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिंदी)</option>
              <option value="Hinglish">Hinglish (Hindi + English)</option>
              <option value="Bilingual">Bilingual (English + हिंदी)</option>
            </select>
          </div>
          <div className="flex items-end">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Applies to new AI analyses, Business Analyst chat, and Devanagari Unicode fonts inside
              PDF &amp; DOCX exports.
            </p>
          </div>
        </div>
      </section>

      {/* Document Studio Preferences */}
      <section className={`br-card p-6 space-y-5 ${sectionHighlight('preferences')}`}>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Document Studio Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-report-type" className="br-label">
              Default Report Mode
            </label>
            <select
              id="settings-report-type"
              value={settings.defaultReportType}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultReportType: e.target.value as ReportType,
                })
              }
              className="br-input"
            >
              {(Object.keys(REPORT_TYPE_META) as ReportType[]).map((key) => (
                <option key={key} value={key}>
                  {REPORT_TYPE_META[key].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-template" className="br-label">
              Default Report Template
            </label>
            <select
              id="settings-template"
              value={settings.defaultTemplate || 'minimal'}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultTemplate: e.target.value as ReportTemplate,
                })
              }
              className="br-input"
            >
              <option value="minimal">Minimal Professional</option>
              <option value="corporate">Corporate Business</option>
              <option value="developer">Developer Technical</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-slate-900 dark:text-slate-100">
          <label
            htmlFor="settings-cover-page"
            className="inline-flex items-center gap-2 cursor-pointer"
          >
            <input
              id="settings-cover-page"
              type="checkbox"
              checked={settings.includeCoverPage}
              onChange={(e) =>
                onUpdateSettings({ ...settings, includeCoverPage: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-[#2447A8]"
            />
            <span>Include Cover Page by default</span>
          </label>
          <label htmlFor="settings-toc" className="inline-flex items-center gap-2 cursor-pointer">
            <input
              id="settings-toc"
              type="checkbox"
              checked={settings.includeToc}
              onChange={(e) => onUpdateSettings({ ...settings, includeToc: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-[#2447A8]"
            />
            <span>Include Table of Contents by default</span>
          </label>
        </div>
      </section>

      {/* Help & Documentation Guide */}
      <section className={`br-card p-6 space-y-4 ${sectionHighlight('help')}`}>
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#2447A8] dark:text-blue-400" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            How BriefReady Verification &amp; Scoring Work
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-1.5">
            <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Verbatim Evidence Rule
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Every Confirmed requirement is checked substring-for-substring against the original
              client text on the server. Any unverified quote is automatically downgraded to
              Unclear.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-1.5">
            <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-[#2447A8] dark:text-blue-400" />
              6-Criteria Readiness Score
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Readiness is scored transparently out of 100 across Objective Clarity, Requirement
              Completeness, Scope Clarity, Deadline Clarity, Budget Clarity, and Technical Clarity.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-1.5">
            <p className="font-semibold text-slate-900 dark:text-white">
              5-Mode Document Studio
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Generate Client Briefs, Developer Specs, Full 20-Section Reports, Requirement
              Checklists, or Clarification Packs and export to A4 PDF, DOCX, Markdown, or Share Link.
            </p>
          </div>
        </div>
      </section>

      {/* Storage & Environment Info */}
      <section className="br-card p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Data Management &amp; Environment
        </h2>
        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
          <p>
            <strong className="text-slate-900 dark:text-white">Storage Mode:</strong>{' '}
            {user && isVerified
              ? 'Cloud Firestore (verified user isolation) + local workspace cache.'
              : 'Local browser workspace storage (sign in with verified account to enable Cloud Firestore sync).'}
          </p>
          <p>
            <strong className="text-slate-900 dark:text-white">AI Service:</strong>{' '}
            {aiConfigured === true
              ? 'Server-side AI analyzer ready'
              : aiConfigured === false
              ? 'Not configured on server'
              : 'Checking server...'}
          </p>
          <p>
            <strong className="text-slate-900 dark:text-white">PDF Generator:</strong>{' '}
            {pdfEngine || 'Detecting...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleBackupJson}
            className="br-btn-secondary px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Workspace JSON ({projects.length} projects)</span>
          </button>

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Project History</span>
          </button>
        </div>
      </section>
    </div>
  );
}
