import { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { ExportLogEntry, ProjectRecord, ProjectStatus } from '../types/briefready';
import { downloadDocxReport, downloadPdfReport } from '../services/apiService';

interface ProjectsViewProps {
  projects: ProjectRecord[];
  filterMode?: 'all' | 'recent' | 'saved-reports';
  onNewAnalysis: () => void;
  onOpenProject: (project: ProjectRecord, target?: 'analysis' | 'questions' | 'report') => void;
  onRenameProject: (id: string, newTitle: string) => void;
  onDuplicateProject: (project: ProjectRecord) => void;
  onDeleteProject: (project: ProjectRecord) => void;
  onRecordExport?: (entry: Omit<ExportLogEntry, 'id' | 'timestamp'>) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function ProjectsView({
  projects,
  filterMode = 'all',
  onNewAnalysis,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onRecordExport,
  onNotify,
}: ProjectsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const sorted = [...projects].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    const list = sorted.filter((p) => {
      if (filterMode === 'saved-reports' && !p.analysis) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (dateFilter !== 'all') {
        const updatedMs = new Date(p.updatedAt).getTime();
        const limitDays = dateFilter === '7d' ? 7 : 30;
        if (now - updatedMs > limitDays * 24 * 60 * 60 * 1000) return false;
      }
      if (!q) return true;
      const title = (p.analysis?.projectTitle || p.input.title || '').toLowerCase();
      const desc = (p.input.description || '').toLowerCase();
      const cat = (p.input.category || '').toLowerCase();
      return title.includes(q) || desc.includes(q) || cat.includes(q);
    });
    return filterMode === 'recent' ? list.slice(0, 12) : list;
  }, [projects, filterMode, search, statusFilter, dateFilter]);

  const handleQuickExport = async (project: ProjectRecord, format: 'pdf' | 'docx') => {
    if (!project.analysis) {
      onNotify('info', 'Analyze this draft project before exporting a report.');
      return;
    }
    try {
      const payload = {
        input: project.input,
        analysis: project.analysis,
        reportType: 'client' as const,
        customizations: project.documentCustomizations,
        includeCoverPage: true,
        includeToc: true,
      };
      if (format === 'pdf') {
        await downloadPdfReport(payload);
        onRecordExport?.({
          projectId: project.id,
          projectTitle: project.analysis.projectTitle,
          format: 'PDF',
          reportType: 'client',
          template: project.documentCustomizations.template || 'minimal',
        });
        onNotify('success', 'Downloaded A4 PDF report');
      } else {
        await downloadDocxReport(payload);
        onRecordExport?.({
          projectId: project.id,
          projectTitle: project.analysis.projectTitle,
          format: 'DOCX',
          reportType: 'client',
          template: project.documentCustomizations.template || 'minimal',
        });
        onNotify('success', 'Downloaded DOCX report');
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Export failed');
    }
  };

  const pageTitle =
    filterMode === 'recent'
      ? 'Recent Projects'
      : filterMode === 'saved-reports'
      ? 'Saved Reports'
      : 'All Projects';

  const pageSubtitle =
    filterMode === 'recent'
      ? 'Most recently updated analyses and active drafts.'
      : filterMode === 'saved-reports'
      ? 'Completed project analyses ready for Document Studio editing and PDF/DOCX export.'
      : 'Manage saved analyses, resume draft projects, rename, duplicate, or export reports.';

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{pageSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project title, category, or description..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | ProjectStatus)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Analyzed">Analyzed</option>
            <option value="Needs Clarification">Needs Clarification</option>
            <option value="Finalized">Finalized</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | '7d' | '30d')}
            aria-label="Filter by date"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium"
          >
            <option value="all">All Dates</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Projects List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <FolderOpen className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            {projects.length === 0 ? 'No saved projects yet' : 'No matching projects found'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {projects.length === 0
              ? 'Analyze a project request to save it to your local workspace history.'
              : 'Adjust your search query, status filter, or date range.'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((p) => {
            const title = p.analysis?.projectTitle || p.input.title || 'Untitled Project';
            const isRenaming = renamingId === p.id;
            return (
              <div
                key={p.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1">
                  {isRenaming ? (
                    <div className="flex items-center gap-2 max-w-md">
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (renameDraft.trim()) {
                            onRenameProject(p.id, renameDraft.trim());
                          }
                          setRenamingId(null);
                        }}
                        className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="text-xs text-slate-500 px-2 py-1.5 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProject(p, 'analysis')}
                        className="font-display text-base font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 truncate cursor-pointer"
                      >
                        {title}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(p.id);
                          setRenameDraft(title);
                        }}
                        title="Rename project"
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>{p.input.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.input.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {p.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Updated {new Date(p.updatedAt).toLocaleDateString()}
                    </span>
                    {p.versions.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {p.versions.length} {p.versions.length === 1 ? 'version' : 'versions'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenProject(p, 'analysis')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Open
                  </button>
                  {p.analysis && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenProject(p, 'report')}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Report
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickExport(p, 'pdf')}
                        title="Export PDF"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickExport(p, 'docx')}
                        title="Export DOCX"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        <span>DOCX</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(p)}
                    title="Duplicate project"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p)}
                    title="Delete project"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-300 dark:hover:border-red-900 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
