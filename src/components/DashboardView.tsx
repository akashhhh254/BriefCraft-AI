import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import type { ActivityEntry, ProjectRecord, ProjectStatus, UserSettings } from '../types/briefready';

interface DashboardViewProps {
  projects: ProjectRecord[];
  activities: ActivityEntry[];
  settings: UserSettings;
  onNewAnalysis: () => void;
  onOpenProject: (project: ProjectRecord, target?: 'analysis' | 'questions' | 'report') => void;
  onDuplicateProject: (project: ProjectRecord) => void;
  onDeleteProject: (project: ProjectRecord) => void;
  onOpenProjects: () => void;
  onOpenSettings: () => void;
}

const STATUS_FILTERS: Array<'All' | ProjectStatus> = [
  'All',
  'Draft',
  'Analyzed',
  'Needs Clarification',
  'Finalized',
];

export function DashboardView({
  projects,
  activities,
  settings,
  onNewAnalysis,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onOpenProjects,
  onOpenSettings,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');

  const stats = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter((p) => Boolean(p.analysis)).length;
    const needsClarification = projects.filter(
      (p) => p.status === 'Needs Clarification'
    ).length;
    const finalized = projects.filter((p) => p.status === 'Finalized').length;
    return { total, completed, needsClarification, finalized };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (!q) return true;
        const title = (p.analysis?.projectTitle || p.input.title || '').toLowerCase();
        const cat = (p.input.category || '').toLowerCase();
        const desc = (p.input.description || '').toLowerCase();
        return title.includes(q) || cat.includes(q) || desc.includes(q);
      })
      .slice(0, 8);
  }, [projects, search, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {settings.displayName || 'Workspace User'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {settings.organization} · {projects.length} saved{' '}
            {projects.length === 1 ? 'project' : 'projects'} in local workspace storage
          </p>
        </div>
        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Project Analysis</span>
        </button>
      </div>

      {/* Real Storage KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Projects</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed Analyses
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {stats.completed}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Needs Clarification
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {stats.needsClarification}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Finalized Reports
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {stats.finalized}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Projects */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Projects
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search projects..."
                  className="w-full sm:w-48 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="button"
                onClick={onOpenProjects}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View all
              </button>
            </div>
          </div>

          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1 overflow-x-auto">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-10 text-center">
              <FolderOpen className="h-9 w-9 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
                {projects.length === 0
                  ? 'No project analyses saved yet'
                  : 'No projects match your current search or filter'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {projects.length === 0
                  ? 'Start by pasting a client request or uploading an existing PDF or DOCX brief.'
                  : 'Try clearing the search query or switching to All status.'}
              </p>
              {projects.length === 0 && (
                <button
                  type="button"
                  onClick={onNewAnalysis}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Start First Analysis</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProjects.map((project) => {
                const title = project.analysis?.projectTitle || project.input.title || 'Untitled Project';
                const readiness = project.analysis?.readinessAssessment?.score;
                const openQuestions =
                  project.analysis?.clientQuestions.filter((q) => !q.answered).length ?? 0;
                return (
                  <div
                    key={project.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project, 'analysis')}
                        className="text-left font-medium text-sm text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 truncate block max-w-full cursor-pointer"
                      >
                        {title}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{project.input.category || 'General'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.input.language}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            project.status === 'Finalized'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : project.status === 'Needs Clarification'
                              ? 'text-amber-700 dark:text-amber-400 font-medium'
                              : 'text-slate-600 dark:text-slate-300 font-medium'
                          }
                        >
                          {project.status}
                        </span>
                        {typeof readiness === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">Readiness {readiness}%</span>
                          </>
                        )}
                        {openQuestions > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{openQuestions} open questions</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project, 'analysis')}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        Open
                      </button>
                      {project.analysis && (
                        <button
                          type="button"
                          onClick={() => onOpenProject(project, 'report')}
                          title="Open Report Preview & Export"
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDuplicateProject(project)}
                        title="Duplicate project"
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(project)}
                        title="Delete project"
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-200 dark:hover:border-red-900 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Actions + Recent Activity */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Quick Actions
            </h2>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={onNewAnalysis}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Analyze a New Request</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={onOpenProjects}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Manage Project History</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings className="h-4 w-4 text-slate-400" />
                  <span>Document &amp; Language Settings</span>
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Actions such as running analyses, answering client questions, and exporting reports
                will appear here.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {activities.slice(0, 6).map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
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
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
