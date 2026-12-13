import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  CheckSquare,
  Clock,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  FolderKanban,
  GitCompare,
  History,
  Home,
  Languages,
  LayoutDashboard,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldAlert,
  Sliders,
  Sparkles,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import type { ProjectRecord } from '../types/briefready';

export type WorkspaceRoute =
  | 'landing'
  | 'brief-review'
  | 'dashboard'
  | 'new-analysis'
  | 'projects'
  | 'recent-projects'
  | 'saved-reports'
  | 'analysis'
  | 'analyst-chat'
  | 'document-analyzer'
  | 'versions'
  | 'risk-analysis'
  | 'questions'
  | 'report'
  | 'client-reports'
  | 'technical-reports'
  | 'export-history'
  | 'settings-preferences'
  | 'settings-language'
  | 'settings-theme'
  | 'settings-account';

interface AppShellProps {
  activeRoute: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute) => void;
  activeProject: ProjectRecord | null;
  analyzedProjects: ProjectRecord[];
  onSelectProject: (id: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  hasUnsavedChanges: boolean;
  children: ReactNode;
}

interface NavGroup {
  label: string;
  items: Array<{
    id: WorkspaceRoute;
    label: string;
    icon: typeof LayoutDashboard;
  }>;
}

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    label: 'WORKSPACE',
    items: [
      { id: 'brief-review', label: 'Brief Review', icon: FileCheck2 },
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'new-analysis', label: 'New Analysis', icon: Plus },
      { id: 'projects', label: 'All Projects', icon: FolderKanban },
      { id: 'recent-projects', label: 'Recent Projects', icon: Clock },
      { id: 'saved-reports', label: 'Saved Reports', icon: CheckSquare },
    ],
  },
  {
    label: 'AI TOOLS',
    items: [
      { id: 'analysis', label: 'Requirement Analyzer', icon: Sparkles },
      { id: 'analyst-chat', label: 'AI Business Analyst', icon: Bot },
      { id: 'document-analyzer', label: 'Document Analyzer', icon: FileUp },
      { id: 'versions', label: 'Version Comparison', icon: GitCompare },
      { id: 'risk-analysis', label: 'Project Risk Analysis', icon: ShieldAlert },
    ],
  },
  {
    label: 'DOCUMENTATION',
    items: [
      { id: 'report', label: 'Document Studio', icon: FileText },
      { id: 'client-reports', label: 'Client Reports', icon: FileSpreadsheet },
      { id: 'technical-reports', label: 'Technical Reports', icon: FileCode2 },
      { id: 'export-history', label: 'Export History', icon: History },
    ],
  },
  {
    label: 'SETTINGS',
    items: [
      { id: 'settings-preferences', label: 'Preferences', icon: Sliders },
      { id: 'settings-language', label: 'Language', icon: Languages },
      { id: 'settings-theme', label: 'Theme', icon: Palette },
      { id: 'settings-account', label: 'Account', icon: UserCircle2 },
    ],
  },
];

const ROUTE_TITLES: Record<WorkspaceRoute, string> = {
  landing: 'Product Overview',
  'brief-review': 'Brief Review & Clarification',
  dashboard: 'Workspace Overview',
  'new-analysis': 'New Project Analysis',
  projects: 'All Projects',
  'recent-projects': 'Recent Projects',
  'saved-reports': 'Saved Reports',
  analysis: 'Requirement Analyzer',
  'analyst-chat': 'AI Business Analyst',
  'document-analyzer': 'Document Analyzer',
  versions: 'Version Comparison',
  'risk-analysis': 'Project Risk & Dependency Analysis',
  questions: 'AI Follow-up Assistant',
  report: 'Document Studio',
  'client-reports': 'Client Reports',
  'technical-reports': 'Technical Reports',
  'export-history': 'Export History',
  'settings-preferences': 'Preferences',
  'settings-language': 'Language Settings',
  'settings-theme': 'Appearance & Theme',
  'settings-account': 'Account & Workspace Data',
};

export function AppShell({
  activeRoute,
  onNavigate,
  activeProject,
  analyzedProjects,
  onSelectProject,
  theme,
  onToggleTheme,
  hasUnsavedChanges,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (route: WorkspaceRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const renderSidebarNav = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5" aria-label="Primary sidebar">
      {SIDEBAR_GROUPS.map((group) => (
        <div key={group.label} className="space-y-0.5">
          {(!sidebarCollapsed || isMobile) && (
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeRoute === item.id ||
              (item.id === 'analysis' && activeRoute === 'questions');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0F2942]/10 dark:bg-sky-950/60 text-[#0F2942] dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                } ${sidebarCollapsed && !isMobile ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-[#0F2942] dark:text-sky-400'
                      : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                  }`}
                />
                {(!sidebarCollapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-[width] duration-200 motion-reduce:transition-none ${
          sidebarCollapsed ? 'w-[64px]' : 'w-[256px]'
        }`}
      >
        <div
          className={`flex items-center h-14 border-b border-slate-200 dark:border-slate-800 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleNavClick('brief-review')}
              className="flex items-center gap-2 font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap cursor-pointer"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0F2942] text-white text-xs font-bold">
                B
              </span>
              <span>BriefReady</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderSidebarNav(false)}

        <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
          {activeProject?.analysis && !sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleNavClick('questions')}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                activeRoute === 'questions'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Activity className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Clarification Q&amp;A</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {activeProject.analysis.clientQuestions.filter((q) => !q.answered).length}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleNavClick('landing')}
            title="Product Overview"
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap ${
              sidebarCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            <Home className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Product Overview</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="flex items-center justify-between h-14 px-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0F2942] text-white text-xs font-bold">
                  B
                </span>
                <span>BriefReady</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarNav(true)}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleNavClick('landing')}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                <Home className="h-4 w-4" />
                <span>Product Overview</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 h-14 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                BriefReady
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {ROUTE_TITLES[activeRoute]}
              </span>
            </div>

            {analyzedProjects.length > 0 &&
              [
                'analysis',
                'analyst-chat',
                'versions',
                'risk-analysis',
                'questions',
                'report',
                'client-reports',
                'technical-reports',
              ].includes(activeRoute) && (
                <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                  <BarChart3 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <select
                    aria-label="Active project context"
                    value={activeProject?.id || ''}
                    onChange={(e) => onSelectProject(e.target.value)}
                    className="max-w-[210px] truncate rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    {analyzedProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.analysis?.projectTitle || p.input.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {hasUnsavedChanges && (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                Unsaved edits
              </span>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {activeRoute !== 'new-analysis' && (
              <button
                type="button"
                onClick={() => handleNavClick('new-analysis')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#163A5C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Full Spec Analysis</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
