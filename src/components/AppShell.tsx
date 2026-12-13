import { useState, type ReactNode } from 'react';
import {
  FileText,
  FolderKanban,
  GitCompare,
  Home,
  LayoutDashboard,
  Menu,
  MessageSquareMore,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { ProjectRecord } from '../types/briefready';

export type WorkspaceRoute =
  | 'landing'
  | 'dashboard'
  | 'new-analysis'
  | 'analysis'
  | 'questions'
  | 'report'
  | 'versions'
  | 'projects'
  | 'settings';

interface AppShellProps {
  activeRoute: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute) => void;
  activeProject: ProjectRecord | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  hasUnsavedChanges: boolean;
  children: ReactNode;
}

export function AppShell({
  activeRoute,
  onNavigate,
  activeProject,
  theme,
  onToggleTheme,
  hasUnsavedChanges,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    id: WorkspaceRoute;
    label: string;
    icon: typeof LayoutDashboard;
    disabled?: boolean;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'new-analysis', label: 'New Analysis', icon: Plus },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
  ];

  const projectNavItems: Array<{
    id: WorkspaceRoute;
    label: string;
    icon: typeof Sparkles;
  }> = [
    { id: 'analysis', label: 'Analysis Results', icon: Sparkles },
    { id: 'questions', label: 'Client Questions', icon: MessageSquareMore },
    { id: 'report', label: 'Report & Export', icon: FileText },
    { id: 'versions', label: 'Version History', icon: GitCompare },
  ];

  const routeTitle: Record<WorkspaceRoute, string> = {
    landing: 'Home',
    dashboard: 'Dashboard',
    'new-analysis': 'New Project Analysis',
    analysis: 'AI Analysis Results',
    questions: 'Client Clarification Questions',
    report: 'Report Editor & Preview',
    versions: 'Version History & Comparison',
    projects: 'Projects & History',
    settings: 'Settings',
  };

  const handleNavClick = (route: WorkspaceRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-150 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        <div className="flex items-center justify-between h-14 px-4 border-b border-slate-200 dark:border-slate-800">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleNavClick('landing')}
              className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap cursor-pointer"
            >
              BriefReady
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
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

        <nav className="flex-1 overflow-y-auto p-3 space-y-6">
          <div className="space-y-1">
            {!sidebarCollapsed && (
              <p className="px-2.5 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                Workspace
              </p>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={item.label}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {activeProject && activeProject.analysis && (
            <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
              {!sidebarCollapsed && (
                <p className="px-2.5 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500 truncate">
                  {activeProject.analysis.projectTitle || activeProject.input.title}
                </p>
              )}
              {projectNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    title={item.label}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            title="Settings"
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeRoute === 'settings'
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Settings</span>}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('landing')}
            title="Landing Page"
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Home Page</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="flex items-center justify-between h-14 px-4 border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                BriefReady
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        activeRoute === item.id
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              {activeProject && activeProject.analysis && (
                <div className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <p className="px-3 pb-1 text-xs font-medium text-slate-400 truncate">
                    {activeProject.analysis.projectTitle}
                  </p>
                  {projectNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                          activeRoute === item.id
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleNavClick('settings')}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('landing')}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  <Home className="h-4 w-4" />
                  <span>Home Page</span>
                </button>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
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
                Workspace
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-medium text-slate-900 dark:text-white truncate">
                {routeTitle[activeRoute]}
              </span>
              {activeProject &&
                (activeRoute === 'analysis' ||
                  activeRoute === 'questions' ||
                  activeRoute === 'report' ||
                  activeRoute === 'versions') && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700 hidden md:inline">/</span>
                    <span className="text-slate-500 dark:text-slate-400 truncate max-w-[220px] hidden md:inline">
                      {activeProject.analysis?.projectTitle || activeProject.input.title}
                    </span>
                  </>
                )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {hasUnsavedChanges && (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                Unsaved edits
              </span>
            )}
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Local Storage
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {activeRoute !== 'new-analysis' && (
              <button
                type="button"
                onClick={() => handleNavClick('new-analysis')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>New Analysis</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
