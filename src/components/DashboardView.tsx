import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Copy,
  FileSearch,
  FileText,
  FileUp,
  FolderOpen,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ActivityEntry,
  ExportLogEntry,
  ProjectRecord,
  ProjectStatus,
  UserSettings,
} from '../types/briefready';

interface DashboardViewProps {
  projects: ProjectRecord[];
  activities: ActivityEntry[];
  exportLogs: ExportLogEntry[];
  settings: UserSettings;
  onNewAnalysis: () => void;
  onOpenDocAnalyzer: () => void;
  onOpenProject: (
    project: ProjectRecord,
    target?:
      | 'analysis'
      | 'evidence-explorer'
      | 'questions'
      | 'report'
      | 'analyst-chat'
      | 'risk-analysis'
  ) => void;
  onDuplicateProject: (project: ProjectRecord) => void;
  onDeleteProject: (project: ProjectRecord) => void;
  onOpenProjects: () => void;
  onOpenExportHistory: () => void;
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
  exportLogs,
  settings,
  onNewAnalysis,
  onOpenDocAnalyzer,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onOpenProjects,
  onOpenExportHistory,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');

  const stats = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter((p) => Boolean(p.analysis)).length;
    const savedDocs = exportLogs.length;
    const draft = projects.filter((p) => p.status === 'Draft').length;
    const analyzed = projects.filter((p) => p.status === 'Analyzed').length;
    const needsClarification = projects.filter((p) => p.status === 'Needs Clarification').length;
    const finalized = projects.filter((p) => p.status === 'Finalized').length;

    const analyzedList = projects.filter((p) => p.analysis);
    const avgReadiness = analyzedList.length
      ? Math.round(
          analyzedList.reduce(
            (sum, p) => sum + (p.analysis?.readinessAssessment?.score ?? 0),
            0
          ) / analyzedList.length
        )
      : null;

    const priorities = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    const requirementBreakdown = { Confirmed: 0, Unclear: 0, Missing: 0 };

    for (const p of analyzedList) {
      if (!p.analysis) continue;
      requirementBreakdown.Confirmed += p.analysis.confirmedRequirements.length;
      requirementBreakdown.Unclear += p.analysis.ambiguousRequirements.length;
      requirementBreakdown.Missing += p.analysis.missingRequirements.length;
      for (const r of p.analysis.functionalRequirements) {
        priorities[r.priority] = (priorities[r.priority] ?? 0) + 1;
      }
    }

    const readinessChartData = analyzedList.slice(0, 6).map((p) => ({
      name: (p.analysis?.projectTitle || p.input.title || 'Project').slice(0, 14),
      score: p.analysis?.readinessAssessment?.score ?? 0,
    }));

    const classificationChartData = [
      { name: 'Confirmed', count: requirementBreakdown.Confirmed, color: '#067647' },
      { name: 'Unclear', count: requirementBreakdown.Unclear, color: '#D97706' },
      { name: 'Missing', count: requirementBreakdown.Missing, color: '#DC2626' },
    ];

    const statusChartData = [
      { name: 'Finalized', count: finalized, color: '#067647' },
      { name: 'Analyzed', count: analyzed, color: '#2447A8' },
      { name: 'Clarifying', count: needsClarification, color: '#D97706' },
      { name: 'Draft', count: draft, color: '#64748B' },
    ];

    return {
      total,
      completed,
      savedDocs,
      draft,
      analyzed,
      needsClarification,
      finalized,
      avgReadiness,
      priorities,
      readinessChartData,
      classificationChartData,
      statusChartData,
    };
  }, [projects, exportLogs]);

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

  const isDark = settings.theme === 'dark';
  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickFill = isDark ? '#94A3B8' : '#64748B';

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {settings.displayName || 'Workspace User'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {settings.organization} · {settings.roleTitle} ·{' '}
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
              {stats.total}
            </span>{' '}
            stored {stats.total === 1 ? 'project' : 'projects'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={onOpenDocAnalyzer} className="br-btn-secondary px-4 py-2 text-sm">
            <FileUp className="h-4 w-4" />
            <span>Upload Brief</span>
          </button>
          <button type="button" onClick={onNewAnalysis} className="br-btn-primary px-4 py-2 text-sm">
            <Plus className="h-4 w-4" />
            <span>New Analysis</span>
          </button>
        </div>
      </div>

      {/* Real Storage KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Projects</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {stats.draft} drafts · {stats.finalized} finalized
          </p>
        </div>

        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Completed Analyses</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {stats.completed}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {stats.avgReadiness !== null
              ? `Avg readiness ${stats.avgReadiness}%`
              : 'No analyzed projects yet'}
          </p>
        </div>

        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saved Exports</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#2447A8] dark:text-blue-400">
            {stats.savedDocs}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={onOpenExportHistory}
              className="font-medium text-[#2447A8] dark:text-blue-400 hover:underline cursor-pointer"
            >
              View export history
            </button>
          </p>
        </div>

        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Needs Clarification</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {stats.needsClarification}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Projects awaiting client replies
          </p>
        </div>
      </div>

      {/* Real Recharts Data Visualizations (grounded strictly in real project metrics) */}
      {projects.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Chart 1: Project Status Counts */}
          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Project Status Breakdown
            </h2>
            <div className="mt-4 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.statusChartData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0F1623' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: isDark ? '#F8FAFC' : '#0F172A',
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {stats.statusChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Classification Distribution */}
          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Requirement Classification Volume
            </h2>
            {stats.completed === 0 ? (
              <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
                Analyze a project to plot Confirmed vs Unclear vs Missing items.
              </p>
            ) : (
              <div className="mt-4 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.classificationChartData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0F1623' : '#FFFFFF',
                        borderColor: isDark ? '#334155' : '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                      }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {stats.classificationChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Chart 3: Readiness Scores */}
          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Brief Readiness Scores (%)
            </h2>
            {stats.readinessChartData.length === 0 ? (
              <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
                Readiness scores appear once at least one brief is analyzed.
              </p>
            ) : (
              <div className="mt-4 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.readinessChartData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0F1623' : '#FFFFFF',
                        borderColor: isDark ? '#334155' : '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                      }}
                    />
                    <Bar dataKey="score" fill={isDark ? '#3B66DF' : '#2447A8'} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Split: Recent Projects & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 br-card overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Projects
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  aria-label="Search recent projects"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search projects..."
                  className="br-input pl-9 pr-3 py-1.5 sm:w-52"
                />
              </div>
              <button
                type="button"
                onClick={onOpenProjects}
                className="text-xs font-semibold text-[#2447A8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View all
              </button>
            </div>
          </div>

          <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-1.5 overflow-x-auto">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#2447A8] dark:bg-[#3B66DF] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-10 text-center">
              <FolderOpen className="h-10 w-10 text-slate-400 mx-auto" />
              <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                {projects.length === 0
                  ? 'Your workspace is ready for your first brief'
                  : 'No projects match your current search or filter'}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                {projects.length === 0
                  ? 'Paste a rough client message, upload a PDF or DOCX document, or try one of the 6 sample presets to generate structured requirements.'
                  : 'Try clearing the search query or switching to All status.'}
              </p>
              {projects.length === 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button type="button" onClick={onNewAnalysis} className="br-btn-primary px-4 py-2 text-sm">
                    <Plus className="h-4 w-4" />
                    <span>Start First Analysis</span>
                  </button>
                  <button type="button" onClick={onOpenDocAnalyzer} className="br-btn-secondary px-4 py-2 text-sm">
                    <FileUp className="h-4 w-4" />
                    <span>Upload PDF / DOCX</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredProjects.map((project) => {
                const title =
                  project.analysis?.projectTitle || project.input.title || 'Untitled Project';
                const readiness = project.analysis?.readinessAssessment?.score;
                return (
                  <div
                    key={project.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project, 'analysis')}
                        className="text-left font-semibold text-sm text-slate-900 dark:text-white hover:text-[#2447A8] dark:hover:text-blue-400 truncate block max-w-full cursor-pointer"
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
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : project.status === 'Needs Clarification'
                              ? 'text-amber-700 dark:text-amber-400 font-semibold'
                              : 'text-slate-700 dark:text-slate-300 font-semibold'
                          }
                        >
                          {project.status}
                        </span>
                        {typeof readiness === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                              Readiness {readiness}%
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project, 'analysis')}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        Open
                      </button>
                      {project.analysis && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project, 'evidence-explorer')}
                            title="Evidence Explorer"
                            aria-label={`Open Evidence Explorer for ${title}`}
                            className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <FileSearch className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project, 'analyst-chat')}
                            title="Ask AI Business Analyst"
                            aria-label={`Ask AI Business Analyst about ${title}`}
                            className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Bot className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project, 'risk-analysis')}
                            title="Project Risk & Dependencies"
                            aria-label={`View risks for ${title}`}
                            className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project, 'report')}
                            title="Open Document Studio"
                            aria-label={`Open document studio for ${title}`}
                            className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onDuplicateProject(project)}
                        title="Duplicate project"
                        aria-label={`Duplicate ${title}`}
                        className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(project)}
                        title="Delete project"
                        aria-label={`Delete ${title}`}
                        className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 cursor-pointer"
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

        {/* Quick Actions & Recent Activity */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Quick Actions
            </h2>
            <div className="mt-3.5 space-y-2">
              <button
                type="button"
                onClick={onNewAnalysis}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Analyze Project Request</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={onOpenDocAnalyzer}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Upload PDF / DOCX Brief</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={onOpenExportHistory}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>View Export History</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Analyses, question updates, and document exports appear here automatically.
              </p>
            ) : (
              <div className="mt-3.5 divide-y divide-slate-200 dark:divide-slate-800">
                {activities.slice(0, 7).map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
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
