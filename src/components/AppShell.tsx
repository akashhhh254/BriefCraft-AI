import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  ChevronDown,
  Clock,
  Download,
  FileCheck2,
  FileCode2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FileUp,
  FolderKanban,
  GitCompare,
  HelpCircle,
  History,
  Home,
  Languages,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareMore,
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
import { useAuth } from '../contexts/AuthContext';
import type { ActivityEntry, ProjectRecord, UserSettings } from '../types/briefready';

export type WorkspaceRoute =
  | 'landing'
  | 'brief-review'
  | 'dashboard'
  | 'new-analysis'
  | 'projects'
  | 'recent-projects'
  | 'saved-reports'
  | 'analysis'
  | 'evidence-explorer'
  | 'analyst-chat'
  | 'document-analyzer'
  | 'versions'
  | 'risk-analysis'
  | 'questions'
  | 'report'
  | 'client-reports'
  | 'technical-reports'
  | 'export-history'
  | 'settings-profile'
  | 'settings-account'
  | 'settings-appearance'
  | 'settings-language'
  | 'settings-preferences'
  | 'settings-help';

interface AppShellProps {
  activeRoute: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute) => void;
  activeProject: ProjectRecord | null;
  analyzedProjects: ProjectRecord[];
  onSelectProject: (id: string) => void;
  userSettings: UserSettings;
  onToggleTheme: () => void;
  onOpenAuthModal: () => void;
  activities?: ActivityEntry[];
  onOpenNotificationsProject?: (projectId: string) => void;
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
    label: 'OVERVIEW',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'new-analysis', label: 'New Analysis', icon: Plus },
      { id: 'projects', label: 'All Projects', icon: FolderKanban },
      { id: 'recent-projects', label: 'Recent Projects', icon: Clock },
      { id: 'brief-review', label: 'Quick Brief Review', icon: FileCheck2 },
    ],
  },
  {
    label: 'AI WORKSPACE',
    items: [
      { id: 'analysis', label: 'Requirement Analyzer', icon: Sparkles },
      { id: 'evidence-explorer', label: 'Evidence Explorer', icon: FileSearch },
      { id: 'risk-analysis', label: 'Risk Analysis', icon: ShieldAlert },
      { id: 'questions', label: 'Client Questions', icon: MessageSquareMore },
      { id: 'analyst-chat', label: 'AI Business Analyst', icon: Bot },
      { id: 'versions', label: 'Version Comparison', icon: GitCompare },
      { id: 'document-analyzer', label: 'Document Upload', icon: FileUp },
    ],
  },
  {
    label: 'DOCUMENTS',
    items: [
      { id: 'report', label: 'Document Studio', icon: FileText },
      { id: 'client-reports', label: 'Client Reports', icon: FileSpreadsheet },
      { id: 'technical-reports', label: 'Developer Reports', icon: FileCode2 },
      { id: 'export-history', label: 'Export History', icon: History },
    ],
  },
  {
    label: 'SETTINGS',
    items: [
      { id: 'settings-profile', label: 'Profile', icon: UserCircle2 },
      { id: 'settings-account', label: 'Account', icon: Sliders },
      { id: 'settings-appearance', label: 'Appearance', icon: Palette },
      { id: 'settings-language', label: 'Language', icon: Languages },
      { id: 'settings-preferences', label: 'Preferences', icon: Sliders },
      { id: 'settings-help', label: 'Help & Guide', icon: HelpCircle },
    ],
  },
];

const ROUTE_TITLES: Record<WorkspaceRoute, string> = {
  landing: 'Website Home',
  'brief-review': 'Quick Brief Review',
  dashboard: 'Workspace Dashboard',
  'new-analysis': 'New Project Analysis',
  projects: 'All Projects',
  'recent-projects': 'Recent Projects',
  'saved-reports': 'Saved Reports',
  analysis: 'Requirement Analyzer',
  'evidence-explorer': 'Evidence Explorer',
  'analyst-chat': 'AI Business Analyst',
  'document-analyzer': 'Document Upload Analyzer',
  versions: 'Version Comparison',
  'risk-analysis': 'Risk & Dependency Analysis',
  questions: 'Client Clarification Q&A',
  report: 'Document Studio',
  'client-reports': 'Client Reports',
  'technical-reports': 'Developer Reports',
  'export-history': 'Export History',
  'settings-profile': 'Profile Settings',
  'settings-account': 'Account & Cloud Sync',
  'settings-appearance': 'Appearance & Theme',
  'settings-language': 'Language Preferences',
  'settings-preferences': 'Document Preferences',
  'settings-help': 'Help & Documentation Guide',
};

export function BriefReadyMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="6" fill="#2447A8" />
      <path
        d="M8.5 8.5H15.5C17.433 8.5 19 10.067 19 12C19 13.091 18.501 14.065 17.719 14.706C18.789 15.276 19.5 16.404 19.5 17.7C19.5 19.633 17.933 21 16 21H8.5V8.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M8.5 14.5H16" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function AppShell({
  activeRoute,
  onNavigate,
  activeProject,
  analyzedProjects,
  onSelectProject,
  userSettings,
  onToggleTheme,
  onOpenAuthModal,
  activities = [],
  onOpenNotificationsProject,
  onExportBackup,
  hasUnsavedChanges,
  children,
}: AppShellProps) {
  const { user, isVerified, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const notificationsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const handleNavClick = (route: WorkspaceRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    setNotificationsOpen(false);
  };

  const displayName = user?.displayName || userSettings.displayName || 'Workspace User';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const renderSidebarNav = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary sidebar">
      {SIDEBAR_GROUPS.map((group) => (
        <div key={group.label} className="space-y-0.5">
          {(!sidebarCollapsed || isMobile) && (
            <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400">
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            const badgeCount =
              item.id === 'questions' && activeProject?.analysis
                ? activeProject.analysis.clientQuestions.filter((q) => !q.answered).length
                : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#2447A8] dark:bg-[#3B66DF] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                } ${sidebarCollapsed && !isMobile ? 'justify-center px-0' : ''}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-500 dark:text-slate-400 group-hover:text-[#2447A8] dark:group-hover:text-blue-400'
                    }`}
                  />
                  {(!sidebarCollapsed || isMobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>
                {(!sidebarCollapsed || isMobile) && badgeCount !== null && badgeCount > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[258px]'
        }`}
      >
        <div
          className={`flex items-center h-16 border-b border-slate-200 dark:border-slate-800 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-2.5 font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap cursor-pointer"
            >
              <BriefReadyMark className="h-7 w-7 shrink-0" />
              <span>BriefReady</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderSidebarNav(false)}

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('landing')}
            title="Website Home"
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap ${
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
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white dark:bg-[#0F1623] border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                <BriefReadyMark className="h-6 w-6 shrink-0" />
                <span>BriefReady</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarNav(true)}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleNavClick('landing')}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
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
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F1623]/95 backdrop-blur-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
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
                'evidence-explorer',
                'analyst-chat',
                'versions',
                'risk-analysis',
                'questions',
                'report',
                'client-reports',
                'technical-reports',
              ].includes(activeRoute) && (
                <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-slate-800">
                  <BarChart3 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                  <select
                    aria-label="Active project context"
                    value={activeProject?.id || ''}
                    onChange={(e) => onSelectProject(e.target.value)}
                    className="max-w-[220px] truncate rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                  >
                    {analyzedProjects.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {p.analysis?.projectTitle || p.input.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasUnsavedChanges && (
              <span className="text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-md px-2.5 py-1 whitespace-nowrap hidden sm:inline-flex">
                Unsaved edits
              </span>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                userSettings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              title={
                userSettings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {userSettings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>

            {activeRoute !== 'new-analysis' && (
              <button
                type="button"
                onClick={() => handleNavClick('new-analysis')}
                className="br-btn-primary px-3 py-2 text-xs sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">New Analysis</span>
              </button>
            )}

            {/* Notifications Popover */}
            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-expanded={notificationsOpen}
                aria-label="Workspace notifications"
                className="relative inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {activities.length > 0 && (
                  <span className="ml-1 font-mono text-[10px] font-bold text-[#2447A8] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 px-1.5 py-0.5 rounded-full tabular-nums">
                    {Math.min(activities.length, 99)}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="animate-enter absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Recent Workspace Activity
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {activities.length} {activities.length === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                  {activities.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No recent workspace activity yet. Analyses and exports appear here.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
                      {activities.slice(0, 8).map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => {
                            if (onOpenNotificationsProject) {
                              onOpenNotificationsProject(act.projectId);
                            } else {
                              handleNavClick('dashboard');
                            }
                            setNotificationsOpen(false);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer block"
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {act.action}
                          </p>
                          <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="truncate">{act.projectTitle}</span>
                            <span className="font-mono tabular-nums shrink-0">
                              {new Date(act.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile / Auth Menu */}
            {user ? (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((v) => !v);
                    setNotificationsOpen(false);
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-label="User profile menu"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={displayName}
                      className="h-6 w-6 rounded-md object-cover shrink-0"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2447A8] text-[11px] font-bold text-white shrink-0">
                      {initials || 'BR'}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[110px] truncate font-semibold text-slate-900 dark:text-slate-100">
                    {displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                </button>

                {profileMenuOpen && (
                  <div className="animate-enter absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-50">
                    <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        {isVerified ? 'Cloud Sync Active' : 'Email Verification Pending'}
                      </p>
                    </div>
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => handleNavClick('dashboard')}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 text-slate-500" />
                        <span>Dashboard Overview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavClick('settings-profile')}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <UserCircle2 className="h-3.5 w-3.5 text-slate-500" />
                        <span>Profile &amp; Settings</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onExportBackup();
                          setProfileMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-slate-500" />
                        <span>Export Workspace JSON</span>
                      </button>
                    </div>
                    <div className="border-t border-slate-200 dark:border-slate-800 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          setProfileMenuOpen(false);
                          await logout();
                          onNavigate('landing');
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="br-btn-secondary px-3 py-1.5 text-xs"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {user && !isVerified && (
          <div className="no-print bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <span>
              Email verification pending for <strong>{user.email}</strong>. Verify your email to enable Cloud Firestore sync.
            </span>
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="font-semibold underline hover:no-underline cursor-pointer"
            >
              Verify Now
            </button>
          </div>
        )}

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
