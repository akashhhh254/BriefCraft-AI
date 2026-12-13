import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  CheckSquare,
  ChevronDown,
  Clock,
  Download,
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
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldAlert,
  Sliders,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import type { ProjectRecord, UserSettings } from '../types/briefready';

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
  | 'settings-account';

interface AppShellProps {
  activeRoute: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute) => void;
  activeProject: ProjectRecord | null;
  analyzedProjects: ProjectRecord[];
  onSelectProject: (id: string) => void;
  userSettings: UserSettings;
  onExportBackup: () => void;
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
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'brief-review', label: 'Brief Review', icon: FileCheck2 },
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
      { id: 'settings-account', label: 'Account', icon: UserCircle2 },
    ],
  },
];

const ROUTE_TITLES: Record<WorkspaceRoute, string> = {
  landing: 'Website Home',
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
  questions: 'Client Clarification Questions',
  report: 'Document Studio',
  'client-reports': 'Client Reports',
  'technical-reports': 'Technical Reports',
  'export-history': 'Export History',
  'settings-preferences': 'Preferences',
  'settings-language': 'Language Settings',
  'settings-account': 'Account & Workspace Data',
};

export function AppShell({
  activeRoute,
  onNavigate,
  activeProject,
  analyzedProjects,
  onSelectProject,
  userSettings,
  onExportBackup,
  hasUnsavedChanges,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const handleNavClick = (route: WorkspaceRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  const initials = (userSettings.displayName || 'PL')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const renderSidebarNav = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary sidebar">
      {SIDEBAR_GROUPS.map((group) => (
        <div key={group.label} className="space-y-0.5">
          {(!sidebarCollapsed || isMobile) && (
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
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
                className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0F2942] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F2942]'
                } ${sidebarCollapsed && !isMobile ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#0F2942]'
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
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 border-r border-slate-200 bg-white transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        <div
          className={`flex items-center h-15 border-b border-slate-200 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-2.5 font-display text-sm font-bold tracking-tight text-[#0F2942] whitespace-nowrap cursor-pointer"
            >
              <svg className="h-6 w-6 shrink-0" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect width="28" height="28" rx="6" fill="#0F2942" />
                <path
                  d="M8.5 8.5H15.5C17.433 8.5 19 10.067 19 12C19 13.091 18.501 14.065 17.719 14.706C18.789 15.276 19.5 16.404 19.5 17.7C19.5 19.633 17.933 21 16 21H8.5V8.5Z"
                  stroke="#FFFFFF"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path d="M8.5 14.5H16" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
              <span>BriefReady</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-md text-slate-500 hover:text-[#0F2942] hover:bg-slate-100 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderSidebarNav(false)}

        <div className="p-3 border-t border-slate-200 space-y-1">
          {activeProject?.analysis && !sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleNavClick('questions')}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                activeRoute === 'questions'
                  ? 'bg-[#0F2942] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F2942]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Activity className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Clarification Q&amp;A</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums opacity-80">
                {activeProject.analysis.clientQuestions.filter((q) => !q.answered).length}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleNavClick('landing')}
            title="Website Home"
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0F2942] transition-colors cursor-pointer whitespace-nowrap ${
              sidebarCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            <Home className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Website Home</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col">
            <div className="flex items-center justify-between h-15 px-4 border-b border-slate-200">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F2942]">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0F2942] text-white text-xs font-bold">
                  B
                </span>
                <span>BriefReady</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarNav(true)}
            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => handleNavClick('landing')}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <Home className="h-4 w-4" />
                <span>Website Home</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 h-15 px-4 sm:px-6 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">BriefReady</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F2942] truncate">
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
                <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-200">
                  <BarChart3 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <select
                    aria-label="Active project context"
                    value={activeProject?.id || ''}
                    onChange={(e) => onSelectProject(e.target.value)}
                    className="max-w-[220px] truncate rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#0F2942] focus:outline-none"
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
              <span className="text-xs font-medium text-amber-700 whitespace-nowrap">
                Unsaved edits
              </span>
            )}

            {activeRoute !== 'new-analysis' && (
              <button
                type="button"
                onClick={() => handleNavClick('new-analysis')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#163A5C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>New Analysis</span>
              </button>
            )}

            {/* User Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-label="User profile menu"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0F2942] text-[11px] font-bold text-white">
                  {initials || 'BR'}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate font-semibold text-slate-900">
                  {userSettings.displayName || 'Workspace User'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="animate-enter absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white shadow-lg py-1.5 z-50">
                  <div className="px-3.5 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {userSettings.displayName || 'Product Lead'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {userSettings.roleTitle} · {userSettings.organization}
                    </p>
                  </div>
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => handleNavClick('dashboard')}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2942] cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-slate-400" />
                      <span>Dashboard Overview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('settings-account')}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2942] cursor-pointer"
                    >
                      <UserCircle2 className="h-3.5 w-3.5 text-slate-400" />
                      <span>Profile &amp; Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExportBackup();
                        setProfileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2942] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-400" />
                      <span>Export Workspace JSON</span>
                    </button>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={() => handleNavClick('landing')}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0F2942] cursor-pointer"
                    >
                      <Home className="h-3.5 w-3.5 text-slate-400" />
                      <span>Back to Website Home</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
