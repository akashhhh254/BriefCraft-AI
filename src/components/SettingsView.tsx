import { Download, Trash2 } from 'lucide-react';
import type {
  LanguageOption,
  ProjectRecord,
  ReportTemplate,
  ReportType,
  UserSettings,
} from '../types/briefready';

interface SettingsViewProps {
  settings: UserSettings;
  projects: ProjectRecord[];
  aiConfigured: boolean | null;
  pdfEngine: string | null;
  activeSection?: 'preferences' | 'language' | 'account';
  onUpdateSettings: (next: UserSettings) => void;
  onClearHistory: () => void;
}

export function SettingsView({
  settings,
  projects,
  aiConfigured,
  pdfEngine,
  activeSection = 'preferences',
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

  const sectionHighlight = (id: 'preferences' | 'language' | 'account') =>
    activeSection === id
      ? 'border-[#0F2942]/40 ring-1 ring-[#0F2942]/15'
      : 'border-slate-200';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F2942]">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure your author profile, analysis language, document studio defaults, and stored
          workspace data.
        </p>
      </div>

      {/* Account & Profile */}
      <section
        className={`rounded-xl border bg-white p-6 space-y-4 ${sectionHighlight('account')}`}
      >
        <h2 className="font-display text-base font-semibold text-slate-900">
          Account &amp; Author Profile
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Display Name</label>
            <input
              type="text"
              value={settings.displayName}
              onChange={(e) => onUpdateSettings({ ...settings, displayName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Organization / Team
            </label>
            <input
              type="text"
              value={settings.organization}
              onChange={(e) => onUpdateSettings({ ...settings, organization: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Role Title</label>
            <input
              type="text"
              value={settings.roleTitle}
              onChange={(e) => onUpdateSettings({ ...settings, roleTitle: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Language & Localization */}
      <section
        className={`rounded-xl border bg-white p-6 space-y-4 ${sectionHighlight('language')}`}
      >
        <h2 className="font-display text-base font-semibold text-slate-900">
          Language &amp; Localization
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Preferred Output Language
            </label>
            <select
              value={settings.preferredLanguage}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  preferredLanguage: e.target.value as LanguageOption,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिंदी)</option>
              <option value="Hinglish">Hinglish (Hindi + English)</option>
              <option value="Bilingual">Bilingual (English + हिंदी)</option>
            </select>
          </div>
          <div className="flex items-end">
            <p className="text-xs text-slate-500 leading-relaxed">
              Applies to new AI analyses, Business Analyst chat, and Devanagari Unicode fonts inside
              PDF &amp; DOCX exports.
            </p>
          </div>
        </div>
      </section>

      {/* Document Studio Preferences */}
      <section
        className={`rounded-xl border bg-white p-6 space-y-5 ${sectionHighlight('preferences')}`}
      >
        <h2 className="font-display text-base font-semibold text-slate-900">
          Document Studio Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Default Report Mode
            </label>
            <select
              value={settings.defaultReportType}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultReportType: e.target.value as ReportType,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none"
            >
              <option value="client">Client-Ready Report</option>
              <option value="developer">Developer Technical Report</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Default Report Template
            </label>
            <select
              value={settings.defaultTemplate || 'minimal'}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultTemplate: e.target.value as ReportTemplate,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none"
            >
              <option value="minimal">Minimal Professional</option>
              <option value="corporate">Corporate Business</option>
              <option value="developer">Developer Technical</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.includeCoverPage}
              onChange={(e) =>
                onUpdateSettings({ ...settings, includeCoverPage: e.target.checked })
              }
              className="rounded border-slate-300 text-[#0F2942] focus:ring-[#0F2942]"
            />
            <span>Include Cover Page by default</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.includeToc}
              onChange={(e) => onUpdateSettings({ ...settings, includeToc: e.target.checked })}
              className="rounded border-slate-300 text-[#0F2942] focus:ring-[#0F2942]"
            />
            <span>Include Table of Contents by default</span>
          </label>
        </div>
      </section>

      {/* Storage & Environment Info */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Data Management &amp; Environment
        </h2>
        <div className="text-xs text-slate-600 space-y-1.5">
          <p>
            <strong>Storage Mode:</strong> Local Workspace Storage (browser storage + local server
            JSON persistence).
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
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Workspace JSON ({projects.length} projects)</span>
          </button>

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Project History</span>
          </button>
        </div>
      </section>
    </div>
  );
}
