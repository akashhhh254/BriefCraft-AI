import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Copy,
  FileText,
  FileUp,
  FolderOpen,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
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
    target?: 'analysis' | 'questions' | 'report' | 'analyst-chat' | 'risk-analysis'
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
    const risks = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    for (const p of analyzedList) {
      if (!p.analysis) continue;
      for (const r of p.analysis.functionalRequirements) {
        priorities[r.priority] = (priorities[r.priority] ?? 0) + 1;
      }
      for (const rk of p.analysis.risks) {
        risks[rk.impact] = (risks[rk.impact] ?? 0) + 1;
      }
    }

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
      risks,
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

  const totalPriorities =
    stats.priorities.Critical +
    stats.priorities.High +
    stats.priorities.Medium +
    stats.priorities.Low;

  const totalRisks =
    stats.risks.Critical + stats.risks.High + stats.risks.Medium + stats.risks.Low;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E4E7EC]">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#172033]">
            Welcome back, {settings.displayName || 'Workspace User'}
          </h1>
          <p className="mt-1 text-sm text-[#475467]">
            {settings.organization} · {settings.roleTitle} ·{' '}
            <span className="font-mono tabular-nums font-medium text-[#172033]">{stats.total}</span>{' '}
            stored {stats.total === 1 ? 'project' : 'projects'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenDocAnalyzer}
            className="br-btn-secondary"
          >
            <FileUp className="h-4 w-4" />
            <span>Upload Brief</span>
          </button>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="br-btn-primary"
          >
            <Plus className="h-4 w-4" />
            <span>New Analysis</span>
          </button>
        </div>
      </div>

      {/* Real Storage KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#667085]">Total Projects</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#172033]">
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-[#475467]">
            {stats.draft} drafts · {stats.finalized} finalized
          </p>
        </div>

        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#667085]">Completed Analyses</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#172033]">
            {stats.completed}
          </p>
          <p className="mt-1 text-xs text-[#475467]">
            {stats.avgReadiness !== null
              ? `Avg readiness ${stats.avgReadiness}%`
              : 'No analyzed projects yet'}
          </p>
        </div>

        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#667085]">Saved Documents</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#2447A8]">
            {stats.savedDocs}
          </p>
          <p className="mt-1 text-xs text-[#475467]">
            <button
              type="button"
              onClick={onOpenExportHistory}
              className="font-medium text-[#2447A8] hover:underline cursor-pointer"
            >
              View export history
            </button>
          </p>
        </div>

        <div className="br-card p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#667085]">Needs Clarification</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#B54708]">
            {stats.needsClarification}
          </p>
          <p className="mt-1 text-xs text-[#475467]">Projects awaiting client replies</p>
        </div>
      </div>

      {/* Real Data Visualizations (only rendered when actual projects exist) */}
      {projects.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Project Status Distribution */}
          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-[#172033]">
              Project Status Distribution
            </h2>
            <div className="mt-4 h-2.5 w-full rounded-full bg-[#F7F8FA] overflow-hidden flex border border-[#E4E7EC]">
              {stats.finalized > 0 && (
                <div
                  style={{ width: `${(stats.finalized / stats.total) * 100}%` }}
                  className="bg-[#067647]"
                  title={`Finalized: ${stats.finalized}`}
                />
              )}
              {stats.analyzed > 0 && (
                <div
                  style={{ width: `${(stats.analyzed / stats.total) * 100}%` }}
                  className="bg-[#2447A8]"
                  title={`Analyzed: ${stats.analyzed}`}
                />
              )}
              {stats.needsClarification > 0 && (
                <div
                  style={{ width: `${(stats.needsClarification / stats.total) * 100}%` }}
                  className="bg-[#B54708]"
                  title={`Needs Clarification: ${stats.needsClarification}`}
                />
              )}
              {stats.draft > 0 && (
                <div
                  style={{ width: `${(stats.draft / stats.total) * 100}%` }}
                  className="bg-[#667085]"
                  title={`Draft: ${stats.draft}`}
                />
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setStatusFilter('Finalized')}
                className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-[#F7F8FA] cursor-pointer"
              >
                <span className="text-[#475467]">Finalized</span>
                <span className="font-mono tabular-nums font-semibold text-[#067647]">
                  {stats.finalized}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('Analyzed')}
                className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-[#F7F8FA] cursor-pointer"
              >
                <span className="text-[#475467]">Analyzed</span>
                <span className="font-mono tabular-nums font-semibold text-[#2447A8]">
                  {stats.analyzed}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('Needs Clarification')}
                className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-[#F7F8FA] cursor-pointer"
              >
                <span className="text-[#475467]">Clarifying</span>
                <span className="font-mono tabular-nums font-semibold text-[#B54708]">
                  {stats.needsClarification}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('Draft')}
                className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-[#F7F8FA] cursor-pointer"
              >
                <span className="text-[#475467]">Draft</span>
                <span className="font-mono tabular-nums font-semibold text-[#475467]">
                  {stats.draft}
                </span>
              </button>
            </div>
          </div>

          {/* Priority Distribution */}
          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-[#172033]">
              Functional Requirement Priorities
            </h2>
            {totalPriorities === 0 ? (
              <p className="mt-4 text-xs text-[#667085]">
                Analyze a project to view requirement priority breakdown.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs">
                {(['Critical', 'High', 'Medium', 'Low'] as const).map((lvl) => {
                  const count = stats.priorities[lvl];
                  const pct = Math.round((count / totalPriorities) * 100);
                  return (
                    <div key={lvl} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[#475467] font-medium">{lvl}</span>
                        <span className="font-mono tabular-nums font-semibold text-[#172033]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F7F8FA] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            lvl === 'Critical'
                              ? 'bg-[#B42318]'
                              : lvl === 'High'
                              ? 'bg-[#B54708]'
                              : lvl === 'Medium'
                              ? 'bg-[#2447A8]'
                              : 'bg-[#667085]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Risk Distribution */}
          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-[#172033]">
              Identified Risk Severity
            </h2>
            {totalRisks === 0 ? (
              <p className="mt-4 text-xs text-[#667085]">
                Risk severity metrics appear once a project is analyzed.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs">
                {(['Critical', 'High', 'Medium', 'Low'] as const).map((lvl) => {
                  const count = stats.risks[lvl];
                  const pct = Math.round((count / totalRisks) * 100);
                  return (
                    <div key={lvl} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[#475467] font-medium">{lvl} Impact</span>
                        <span className="font-mono tabular-nums font-semibold text-[#172033]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F7F8FA] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            lvl === 'Critical'
                              ? 'bg-[#B42318]'
                              : lvl === 'High'
                              ? 'bg-[#B54708]'
                              : lvl === 'Medium'
                              ? 'bg-[#2447A8]'
                              : 'bg-[#667085]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Split: Recent Projects & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 br-card overflow-hidden">
          <div className="p-5 border-b border-[#E4E7EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-[#172033]">
              Recent Projects
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="h-4 w-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search recent projects"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search projects..."
                  className="w-full sm:w-52 rounded-lg border border-[#D0D5DD] bg-white pl-9 pr-3 py-1.5 text-sm text-[#172033] placeholder:text-[#667085] focus:border-[#2447A8] focus:outline-none focus:ring-2 focus:ring-[#2447A8]/15"
                />
              </div>
              <button
                type="button"
                onClick={onOpenProjects}
                className="text-xs font-semibold text-[#2447A8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View all
              </button>
            </div>
          </div>

          <div className="px-5 py-2.5 border-b border-[#E4E7EC] bg-[#F7F8FA] flex items-center gap-1.5 overflow-x-auto">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#2447A8] text-white'
                    : 'text-[#475467] hover:bg-white hover:text-[#172033]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-10 text-center">
              <FolderOpen className="h-10 w-10 text-[#667085] mx-auto" />
              <p className="mt-3 text-sm font-semibold text-[#172033]">
                {projects.length === 0
                  ? 'Your workspace is ready for your first brief'
                  : 'No projects match your current search or filter'}
              </p>
              <p className="mt-1 text-xs text-[#475467] max-w-md mx-auto">
                {projects.length === 0
                  ? 'Paste a rough client message, upload a PDF or DOCX document, or try a sample prompt to generate structured requirements.'
                  : 'Try clearing the search query or switching to All status.'}
              </p>
              {projects.length === 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onNewAnalysis}
                    className="br-btn-primary"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Start First Analysis</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDocAnalyzer}
                    className="br-btn-secondary"
                  >
                    <FileUp className="h-4 w-4" />
                    <span>Upload PDF / DOCX</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#E4E7EC]">
              {filteredProjects.map((project) => {
                const title =
                  project.analysis?.projectTitle || project.input.title || 'Untitled Project';
                const readiness = project.analysis?.readinessAssessment?.score;
                return (
                  <div
                    key={project.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F8FA] transition-colors"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project, 'analysis')}
                        className="text-left font-semibold text-sm text-[#172033] hover:text-[#2447A8] truncate block max-w-full cursor-pointer"
                      >
                        {title}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#667085]">
                        <span>{project.input.category || 'General'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.input.language}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            project.status === 'Finalized'
                              ? 'text-[#067647] font-semibold'
                              : project.status === 'Needs Clarification'
                              ? 'text-[#B54708] font-semibold'
                              : 'text-[#475467] font-semibold'
                          }
                        >
                          {project.status}
                        </span>
                        {typeof readiness === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-[#172033]">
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
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-[#D0D5DD] bg-white text-[#172033] hover:bg-[#F7F8FA] cursor-pointer whitespace-nowrap"
                      >
                        Open
                      </button>
                      {project.analysis && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project, 'analyst-chat')}
                            title="Ask AI Business Analyst"
                            aria-label={`Ask AI Business Analyst about ${title}`}
                            className="p-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#475467] hover:bg-[#F7F8FA] hover:text-[#172033] cursor-pointer"
                          >
                            <Bot className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project, 'risk-analysis')}
                            title="Project Risk & Dependencies"
                            aria-label={`View risks for ${title}`}
                            className="p-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#475467] hover:bg-[#F7F8FA] hover:text-[#172033] cursor-pointer"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project, 'report')}
                            title="Open Document Studio"
                            aria-label={`Open document studio for ${title}`}
                            className="p-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#475467] hover:bg-[#F7F8FA] hover:text-[#172033] cursor-pointer"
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
                        className="p-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#475467] hover:bg-[#F7F8FA] hover:text-[#172033] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(project)}
                        title="Delete project"
                        aria-label={`Delete ${title}`}
                        className="p-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#667085] hover:text-[#B42318] hover:border-[#FECDCA] cursor-pointer"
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
            <h2 className="font-display text-sm font-bold text-[#172033]">
              Quick Actions
            </h2>
            <div className="mt-3.5 space-y-2">
              <button
                type="button"
                onClick={onNewAnalysis}
                className="flex w-full items-center justify-between rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F7F8FA] hover:border-[#D0D5DD] transition-colors cursor-pointer"
              >
                <span>Analyze Project Request</span>
                <ArrowRight className="h-4 w-4 text-[#667085]" />
              </button>
              <button
                type="button"
                onClick={onOpenDocAnalyzer}
                className="flex w-full items-center justify-between rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F7F8FA] hover:border-[#D0D5DD] transition-colors cursor-pointer"
              >
                <span>Upload PDF / DOCX Brief</span>
                <ArrowRight className="h-4 w-4 text-[#667085]" />
              </button>
              <button
                type="button"
                onClick={onOpenExportHistory}
                className="flex w-full items-center justify-between rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F7F8FA] hover:border-[#D0D5DD] transition-colors cursor-pointer"
              >
                <span>View Export History</span>
                <ArrowRight className="h-4 w-4 text-[#667085]" />
              </button>
            </div>
          </div>

          <div className="br-card p-5">
            <h2 className="font-display text-sm font-bold text-[#172033]">
              Recent Activity
            </h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-xs text-[#667085]">
                Analyses, question updates, and document exports will be logged here automatically.
              </p>
            ) : (
              <div className="mt-3.5 divide-y divide-[#E4E7EC]">
                {activities.slice(0, 7).map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold text-[#172033] truncate">
                      {act.action}
                    </p>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-[#667085]">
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
