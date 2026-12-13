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
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{pageSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={onNewAnalysis}
          className="br-btn-primary"
        >
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Filters */}
      <div className="br-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search projects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project title, category, or description..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-[#2447A8] focus:outline-none focus:ring-2 focus:ring-[#2447A8]/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | ProjectStatus)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
          >
            <option value="All" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">All Statuses</option>
            <option value="Draft" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">Draft</option>
            <option value="Analyzed" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">Analyzed</option>
            <option value="Needs Clarification" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
              Needs Clarification
            </option>
            <option value="Finalized" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">Finalized</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | '7d' | '30d')}
            aria-label="Filter by date"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
          >
            <option value="all" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">All Dates</option>
            <option value="7d" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">Last 7 Days</option>
            <option value="30d" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Projects List */}
      {filtered.length === 0 ? (
        <div className="br-card p-12 text-center">
          <FolderOpen className="h-10 w-10 text-slate-500 dark:text-slate-400 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {projects.length === 0 ? 'No saved projects yet' : 'No matching projects found'}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {projects.length === 0
              ? 'Analyze a project request to save it to your local workspace history.'
              : 'Adjust your search query, status filter, or date range.'}
          </p>
        </div>
      ) : (
        <div className="br-card divide-y divide-slate-200 dark:divide-slate-800">
          {filtered.map((p) => {
            const title = p.analysis?.projectTitle || p.input.title || 'Untitled Project';
            const isRenaming = renamingId === p.id;
            return (
              <div
                key={p.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  {isRenaming ? (
                    <div className="flex items-center gap-2 max-w-md">
                      <input
                        type="text"
                        aria-label="Rename project title"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (renameDraft.trim()) {
                            onRenameProject(p.id, renameDraft.trim());
                          }
                          setRenamingId(null);
                        }}
                        className="rounded-md bg-[#2447A8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#193987] cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 px-2 py-1.5 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProject(p, 'analysis')}
                        className="font-display text-base font-bold text-slate-900 dark:text-slate-100 hover:text-[#2447A8] dark:hover:text-blue-400 truncate cursor-pointer"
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
                        aria-label={`Rename ${title}`}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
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
                    <span
                      className={
                        p.status === 'Finalized'
                          ? 'font-semibold text-[#067647]'
                          : p.status === 'Needs Clarification'
                          ? 'font-semibold text-[#B54708]'
                          : 'font-semibold text-slate-900 dark:text-slate-100'
                      }
                    >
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
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                  >
                    Open
                  </button>
                  {p.analysis && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenProject(p, 'report')}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                      >
                        Report
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickExport(p, 'pdf')}
                        title="Export PDF"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickExport(p, 'docx')}
                        title="Export DOCX"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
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
                    aria-label={`Duplicate ${title}`}
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p)}
                    title="Delete project"
                    aria-label={`Delete ${title}`}
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] text-slate-500 dark:text-slate-400 hover:text-[#B42318] hover:border-[#FECDCA] cursor-pointer"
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
