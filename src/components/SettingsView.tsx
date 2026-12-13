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
      ? 'border-[#C7D7FE] ring-1 ring-[#2447A8]/15'
      : 'border-[#E4E7EC]';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="pb-4 border-b border-[#E4E7EC]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#172033]">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-[#475467]">
          Configure your author profile, analysis language, document studio defaults, and stored
          workspace data.
        </p>
      </div>

      {/* Account & Profile */}
      <section className={`br-card p-6 space-y-4 ${sectionHighlight('account')}`}>
        <h2 className="font-display text-base font-semibold text-[#172033]">
          Account &amp; Author Profile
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

      {/* Language & Localization */}
      <section className={`br-card p-6 space-y-4 ${sectionHighlight('language')}`}>
        <h2 className="font-display text-base font-semibold text-[#172033]">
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
              <option value="English" className="bg-white text-[#172033]">
                English
              </option>
              <option value="Hindi" className="bg-white text-[#172033]">
                Hindi (हिंदी)
              </option>
              <option value="Hinglish" className="bg-white text-[#172033]">
                Hinglish (Hindi + English)
              </option>
              <option value="Bilingual" className="bg-white text-[#172033]">
                Bilingual (English + हिंदी)
              </option>
            </select>
          </div>
          <div className="flex items-end">
            <p className="text-xs text-[#475467] leading-relaxed">
              Applies to new AI analyses, Business Analyst chat, and Devanagari Unicode fonts inside
              PDF &amp; DOCX exports.
            </p>
          </div>
        </div>
      </section>

      {/* Document Studio Preferences */}
      <section className={`br-card p-6 space-y-5 ${sectionHighlight('preferences')}`}>
        <h2 className="font-display text-base font-semibold text-[#172033]">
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
              <option value="client" className="bg-white text-[#172033]">
                Client-Ready Report
              </option>
              <option value="developer" className="bg-white text-[#172033]">
                Developer Technical Report
              </option>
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
              <option value="minimal" className="bg-white text-[#172033]">
                Minimal Professional
              </option>
              <option value="corporate" className="bg-white text-[#172033]">
                Corporate Business
              </option>
              <option value="developer" className="bg-white text-[#172033]">
                Developer Technical
              </option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-[#172033]">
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
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#2447A8]"
            />
            <span>Include Cover Page by default</span>
          </label>
          <label htmlFor="settings-toc" className="inline-flex items-center gap-2 cursor-pointer">
            <input
              id="settings-toc"
              type="checkbox"
              checked={settings.includeToc}
              onChange={(e) => onUpdateSettings({ ...settings, includeToc: e.target.checked })}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#2447A8]"
            />
            <span>Include Table of Contents by default</span>
          </label>
        </div>
      </section>

      {/* Storage & Environment Info */}
      <section className="br-card p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#172033]">
          Data Management &amp; Environment
        </h2>
        <div className="text-xs text-[#475467] space-y-1.5">
          <p>
            <strong className="text-[#172033]">Storage Mode:</strong> Local Workspace Storage (browser
            storage + local server JSON persistence).
          </p>
          <p>
            <strong className="text-[#172033]">AI Service:</strong>{' '}
            {aiConfigured === true
              ? 'Server-side AI analyzer ready'
              : aiConfigured === false
              ? 'Not configured on server'
              : 'Checking server...'}
          </p>
          <p>
            <strong className="text-[#172033]">PDF Generator:</strong> {pdfEngine || 'Detecting...'}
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
            className="inline-flex items-center gap-2 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-4 py-2 text-xs font-semibold text-[#B42318] hover:bg-[#FEE4E2] transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Project History</span>
          </button>
        </div>
      </section>
    </div>
  );
}
