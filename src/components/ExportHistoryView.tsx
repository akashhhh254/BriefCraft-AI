import { Download, FileSpreadsheet, FileText, History } from 'lucide-react';
import {
  REPORT_TYPE_META,
  type ExportLogEntry,
  type ProjectRecord,
} from '../types/briefready';
import { downloadDocxReport, downloadPdfReport } from '../services/apiService';

interface ExportHistoryViewProps {
  logs: ExportLogEntry[];
  projects: ProjectRecord[];
  onOpenProjectReport: (project: ProjectRecord) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function ExportHistoryView({
  logs,
  projects,
  onOpenProjectReport,
  onNotify,
}: ExportHistoryViewProps) {
  const handleReExport = async (log: ExportLogEntry, format: 'pdf' | 'docx') => {
    const project = projects.find((p) => p.id === log.projectId);
    if (!project || !project.analysis) {
      onNotify('info', 'The original project is no longer available in storage.');
      return;
    }
    try {
      const payload = {
        input: project.input,
        analysis: project.analysis,
        reportType: log.reportType,
        customizations: { ...project.documentCustomizations, template: log.template },
      };
      if (format === 'pdf') {
        await downloadPdfReport(payload);
        onNotify('success', 'Re-exported A4 PDF');
      } else {
        await downloadDocxReport(payload);
        onNotify('success', 'Re-exported DOCX');
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Export failed');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Export History
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Audit log of every PDF, DOCX, Markdown, and Print document generated from BriefReady.
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="br-card p-12 text-center">
          <History className="h-9 w-9 text-slate-400 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            No document exports recorded yet
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Generate a PDF, DOCX, Markdown, or Print report in Document Studio to see export
            records here.
          </p>
        </div>
      ) : (
        <div className="br-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">Project</th>
                <th className="py-3 px-4 font-semibold">Format</th>
                <th className="py-3 px-4 font-semibold">Report Mode</th>
                <th className="py-3 px-4 font-semibold">Template</th>
                <th className="py-3 px-4 font-semibold">Exported At</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {logs.map((log) => {
                const project = projects.find((p) => p.id === log.projectId);
                const modeLabel =
                  REPORT_TYPE_META[log.reportType]?.shortLabel || log.reportType;
                return (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {log.projectTitle}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#2447A8] dark:text-blue-400">
                      {log.format}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {modeLabel}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize text-slate-600 dark:text-slate-300">
                      {log.template}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {project?.analysis && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenProjectReport(project)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <FileText className="h-3 w-3" />
                            <span>Studio</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReExport(log, 'pdf')}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReExport(log, 'docx')}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <FileSpreadsheet className="h-3 w-3" />
                            <span>DOCX</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
