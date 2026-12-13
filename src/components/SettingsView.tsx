import { Download, Moon, Sun, Trash2 } from 'lucide-react';
import type {
  LanguageOption,
  ProjectRecord,
  ReportType,
  UserSettings,
} from '../types/briefready';

interface SettingsViewProps {
  settings: UserSettings;
  projects: ProjectRecord[];
  aiConfigured: boolean | null;
  pdfEngine: string | null;
  onUpdateSettings: (next: UserSettings) => void;
  onClearHistory: () => void;
}

export function SettingsView({
  settings,
  projects,
  aiConfigured,
  pdfEngine,
  onUpdateSettings,
  onClearHistory,
}: SettingsViewProps) {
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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configure your profile, default language, theme, document layout, and local storage.
        </p>
      </div>

      {/* Profile */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Profile Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Display Name</label>
            <input
              type="text"
              value={settings.displayName}
              onChange={(e) => onUpdateSettings({ ...settings, displayName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Organization / Team</label>
            <input
              type="text"
              value={settings.organization}
              onChange={(e) => onUpdateSettings({ ...settings, organization: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Role Title</label>
            <input
              type="text"
              value={settings.roleTitle}
              onChange={(e) => onUpdateSettings({ ...settings, roleTitle: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Analysis &amp; Document Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Preferred Language</label>
            <select
              value={settings.preferredLanguage}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  preferredLanguage: e.target.value as LanguageOption,
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिंदी)</option>
              <option value="Bilingual">Bilingual (English + हिंदी)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Default Report Type</label>
            <select
              value={settings.defaultReportType}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultReportType: e.target.value as ReportType,
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="client">Client-Ready Report</option>
              <option value="developer">Developer Technical Report</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Theme</label>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  settings.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.includeCoverPage}
              onChange={(e) =>
                onUpdateSettings({ ...settings, includeCoverPage: e.target.checked })
              }
            />
            <span>Include Cover Page by default</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.includeToc}
              onChange={(e) => onUpdateSettings({ ...settings, includeToc: e.target.checked })}
            />
            <span>Include Table of Contents by default</span>
          </label>
        </div>
      </section>

      {/* Storage & Environment Info */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Data Management &amp; Environment
        </h2>
        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
          <p>
            <strong>Storage Mode:</strong> Local Workspace Storage (browser storage + local server
            JSON persistence). Cloud synchronization is not enabled because Firebase credentials are
            not configured.
          </p>
          <p>
            <strong>AI Service:</strong>{' '}
            {aiConfigured === true
              ? 'Server-side Gemini API configured'
              : aiConfigured === false
              ? 'Not configured (set GEMINI_API_KEY in Settings > Secrets)'
              : 'Checking server...'}
          </p>
          <p>
            <strong>PDF Generator:</strong> {pdfEngine || 'Detecting...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleBackupJson}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Workspace JSON ({projects.length} projects)</span>
          </button>

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900 px-4 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Project History</span>
          </button>
        </div>
      </section>
    </div>
  );
}
