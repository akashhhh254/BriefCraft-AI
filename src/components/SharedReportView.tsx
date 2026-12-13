import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Loader2, Printer } from 'lucide-react';
import {
  getOrderedSectionsForReport,
  REPORT_TYPE_META,
  SECTION_LABELS,
  type ProjectRecord,
  type ReportType,
} from '../types/briefready';
import {
  downloadDocxReport,
  downloadPdfReport,
  fetchSharedProject,
} from '../services/apiService';
import { loadSharedReportFromFirestore } from '../services/firestoreService';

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
    (async () => {
      try {
        const fsProj = await loadSharedReportFromFirestore(token).catch(() => null);
        if (fsProj && active) {
          setProject(fsProj);
          setLoading(false);
          return;
        }
        const serverProj = await fetchSharedProject(token);
        if (active) setProject(serverProj);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load shared report');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#090D16]">
        <Loader2 className="h-6 w-6 animate-spin text-[#2447A8] dark:text-blue-400" />
      </div>
    );
  }

  if (error || !project || !project.analysis) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#090D16] p-6">
        <div className="max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-8 text-center space-y-4 shadow-sm">
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Shared report unavailable
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {error || 'This link may have been disabled by the project owner.'}
          </p>
          <button
            type="button"
            onClick={onExitShare}
            className="br-btn-primary px-4 py-2 text-sm"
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
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onExitShare}
            className="font-display text-base font-bold text-slate-900 dark:text-white hover:text-[#2447A8] dark:hover:text-blue-400 cursor-pointer"
          >
            BriefReady
          </button>
          <span className="rounded-md bg-[#EEF3FF] dark:bg-blue-950/60 border border-[#C7D7FE] dark:border-blue-800 px-2.5 py-0.5 text-xs font-semibold text-[#2447A8] dark:text-blue-300">
            Read-Only Shared Brief
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Shared report view mode"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
          >
            {(Object.keys(REPORT_TYPE_META) as ReportType[]).map((key) => (
              <option key={key} value={key}>
                {REPORT_TYPE_META[key].shortLabel}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="br-btn-secondary px-3 py-1.5 text-xs"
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
            className="br-btn-primary px-3.5 py-1.5 text-xs"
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
            className="br-btn-secondary px-3 py-1.5 text-xs"
          >
            <span>DOCX</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl my-8 bg-white text-slate-900 border border-slate-200 shadow-sm p-10 space-y-8 a4-print-page">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
            {REPORT_TYPE_META[reportType].label}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-950">
            {analysis.projectTitle}
          </h1>
          <p className="mt-2 text-xs text-slate-600">
            {project.input.category} · {project.input.language} · Readiness{' '}
            {analysis.readinessAssessment.score}/100 ({analysis.readinessAssessment.level})
          </p>
        </div>

        {sections.map((key, idx) => (
          <section key={key} className="space-y-2">
            <h2 className="font-display text-lg font-bold text-slate-950 border-b border-slate-200 pb-1">
              {String(idx + 1).padStart(2, '0')}.{' '}
              {(SECTION_LABELS[key] || key).replace(/^\d+\.\s+/, '')}
            </h2>
            <div className="text-sm text-slate-700 whitespace-pre-wrap">
              {typeof (analysis as unknown as Record<string, unknown>)[key] === 'string' ? (
                String((analysis as unknown as Record<string, unknown>)[key])
              ) : (
                <pre className="font-sans whitespace-pre-wrap text-xs bg-slate-50 text-slate-900 p-3 rounded border border-slate-200">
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
