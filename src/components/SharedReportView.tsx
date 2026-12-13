import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Loader2, Printer } from 'lucide-react';
import type { ProjectRecord, ReportType } from '../types/briefready';
import { getOrderedSectionsForReport, SECTION_LABELS } from '../types/briefready';
import {
  downloadDocxReport,
  downloadPdfReport,
  fetchSharedProject,
} from '../services/apiService';

interface SharedReportViewProps {
  token: string;
  onExitShare: () => void;
}

export function SharedReportView({ token, onExitShare }: SharedReportViewProps) {
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<ReportType>('client');

  useEffect(() => {
    let active = true;
    fetchSharedProject(token)
      .then((proj) => {
        if (active) setProject(proj);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load shared report');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
      </div>
    );
  }

  if (error || !project || !project.analysis) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Shared report unavailable
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {error || 'This link may have been disabled by the project owner.'}
          </p>
          <button
            type="button"
            onClick={onExitShare}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Go to BriefReady</span>
          </button>
        </div>
      </div>
    );
  }

  const analysis = project.analysis;
  const sections = getOrderedSectionsForReport(reportType, project.documentCustomizations);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onExitShare}
            className="font-display text-base font-bold text-slate-900 dark:text-white cursor-pointer"
          >
            BriefReady
          </button>
          <span className="text-xs text-slate-500">Read-Only Shared Brief</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setReportType('client')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                reportType === 'client'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Client Brief
            </button>
            <button
              type="button"
              onClick={() => setReportType('developer')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                reportType === 'developer'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Developer Spec
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadPdfReport({
                input: project.input,
                analysis,
                reportType,
                customizations: project.documentCustomizations,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadDocxReport({
                input: project.input,
                analysis,
                reportType,
                customizations: project.documentCustomizations,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <span>DOCX</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl my-8 bg-white text-slate-900 border border-slate-200 shadow-sm p-10 space-y-8 a4-print-page">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            {reportType === 'client' ? 'Client-Ready Project Brief' : 'Developer Technical Specification'}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-950">
            {analysis.projectTitle}
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            {project.input.category} · {project.input.language} · Readiness{' '}
            {analysis.readinessAssessment.score}/100
          </p>
        </div>

        {sections.map((key, idx) => (
          <section key={key} className="space-y-2">
            <h2 className="font-display text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
              {String(idx + 1).padStart(2, '0')}.{' '}
              {(SECTION_LABELS[key] || key).replace(/^[A-Z]\.\s+/, '')}
            </h2>
            <div className="text-sm text-slate-700 whitespace-pre-wrap">
              {typeof (analysis as unknown as Record<string, unknown>)[key] === 'string' ? (
                String((analysis as unknown as Record<string, unknown>)[key])
              ) : (
                <pre className="font-sans whitespace-pre-wrap text-xs bg-slate-50 p-3 rounded border border-slate-200">
                  {JSON.stringify((analysis as unknown as Record<string, unknown>)[key], null, 2)}
                </pre>
              )}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
