import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileCode2,
  FileSpreadsheet,
  Link2,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AnalysisData,
  DocumentCustomizations,
  ExportLogEntry,
  Priority,
  ProjectRecord,
  ReportTemplate,
  ReportType,
  UserSettings,
} from '../types/briefready';
import {
  CHECKLIST_REPORT_SECTIONS,
  CLARIFICATION_REPORT_SECTIONS,
  CLIENT_REPORT_SECTIONS,
  DEFAULT_SECTION_ORDER,
  DEVELOPER_REPORT_SECTIONS,
  getOrderedSectionsForReport,
  REPORT_TYPE_META,
  SECTION_LABELS,
} from '../types/briefready';
import {
  downloadDocxReport,
  downloadMarkdownReport,
  downloadPdfReport,
} from '../services/apiService';

interface ReportWorkspaceViewProps {
  project: ProjectRecord;
  settings: UserSettings;
  forcedReportType?: ReportType;
  hasUnsavedChanges: boolean;
  onUpdateProjectDraft: (
    analysis: AnalysisData,
    customizations: DocumentCustomizations,
    status?: ProjectRecord['status']
  ) => void;
  onSaveProject: () => void;
  onRestoreOriginal: () => void;
  onToggleShare: () => Promise<string | null>;
  onRecordExport: (entry: Omit<ExportLogEntry, 'id' | 'timestamp'>) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function ReportWorkspaceView({
  project,
  settings,
  forcedReportType,
  hasUnsavedChanges,
  onUpdateProjectDraft,
  onSaveProject,
  onRestoreOriginal,
  onToggleShare,
  onRecordExport,
  onNotify,
}: ReportWorkspaceViewProps) {
  const [reportType, setReportType] = useState<ReportType>(
    forcedReportType || settings.defaultReportType
  );
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [zoom, setZoom] = useState<number>(95);
  const [currentPageIdx, setCurrentPageIdx] = useState<number>(0);
  const [showAllPages, setShowAllPages] = useState<boolean>(true);
  const [includeCoverPage, setIncludeCoverPage] = useState<boolean>(settings.includeCoverPage);
  const [includeToc, setIncludeToc] = useState<boolean>(settings.includeToc);
  const [exportingType, setExportingType] = useState<'pdf' | 'docx' | null>(null);
  const [selectedEditSection, setSelectedEditSection] = useState<string>('executiveSummary');

  useEffect(() => {
    if (forcedReportType) {
      setReportType(forcedReportType);
      setCurrentPageIdx(0);
    }
  }, [forcedReportType]);

  const analysis = project.analysis;
  const customizations = project.documentCustomizations;
  const activeTemplate: ReportTemplate =
    customizations.template || settings.defaultTemplate || 'minimal';

  const orderedSections = useMemo(
    () => getOrderedSectionsForReport(reportType, customizations),
    [reportType, customizations]
  );

  const allModeSections = useMemo(() => {
    const pool =
      reportType === 'developer'
        ? DEVELOPER_REPORT_SECTIONS
        : reportType === 'full'
        ? DEFAULT_SECTION_ORDER
        : reportType === 'checklist'
        ? CHECKLIST_REPORT_SECTIONS
        : reportType === 'clarification'
        ? CLARIFICATION_REPORT_SECTIONS
        : CLIENT_REPORT_SECTIONS;
    const allowed = new Set(pool);
    const base = customizations.sectionOrder?.length
      ? customizations.sectionOrder.filter((k) => allowed.has(k))
      : [];
    for (const k of allowed) {
      if (!base.includes(k)) base.push(k);
    }
    return base;
  }, [reportType, customizations.sectionOrder]);

  // Build logical preview pages: Cover, TOC, then grouped section pages (2-3 sections per page or 1 large table section)
  const previewPages = useMemo(() => {
    if (!analysis) return [];
    const pages: Array<{ id: string; title: string; kind: 'cover' | 'toc' | 'sections'; sectionKeys: string[] }> = [];
    if (includeCoverPage) {
      pages.push({ id: 'page-cover', title: 'Cover Page', kind: 'cover', sectionKeys: [] });
    }
    if (includeToc) {
      pages.push({ id: 'page-toc', title: 'Table of Contents', kind: 'toc', sectionKeys: [] });
    }
    // Group sections into clean A4-proportioned pages (2 sections per page for crisp pagination preview)
    for (let i = 0; i < orderedSections.length; i += 2) {
      const slice = orderedSections.slice(i, i + 2);
      pages.push({
        id: `page-sec-${i}`,
        title: slice.map((k) => SECTION_LABELS[k] || k).join(' & '),
        kind: 'sections',
        sectionKeys: slice,
      });
    }
    return pages;
  }, [analysis, includeCoverPage, includeToc, orderedSections]);

  if (!analysis) {
    return (
      <div className="mx-auto max-w-2xl br-card p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Analyze this project first before editing or exporting reports.
        </p>
      </div>
    );
  }

  const docTitle =
    customizations.reportTitleOverride?.trim() || analysis.projectTitle || project.input.title;
  const reportLabel = REPORT_TYPE_META[reportType]?.label || 'Project Brief';
  const versionLabel = customizations.versionLabel?.trim() || 'v1.0';
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const getHeading = (key: string, idx: number) => {
    const custom = customizations.sectionHeadingOverrides?.[key]?.trim();
    const base = custom || SECTION_LABELS[key] || key;
    return `${String(idx + 1).padStart(2, '0')}. ${base.replace(/^\d+\.\s+/, '')}`;
  };

  const updateAnalysis = (patch: Partial<AnalysisData>) => {
    onUpdateProjectDraft({ ...analysis, ...patch }, customizations);
  };

  const updateCustomizations = (patch: Partial<DocumentCustomizations>) => {
    onUpdateProjectDraft(analysis, { ...customizations, ...patch });
  };

  const moveSection = (key: string, dir: -1 | 1) => {
    const order = [...(customizations.sectionOrder.length ? customizations.sectionOrder : orderedSections)];
    const idx = order.indexOf(key);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= order.length) return;
    [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
    updateCustomizations({ sectionOrder: order });
  };

  const toggleSectionVisibility = (key: string) => {
    const hidden = new Set(customizations.hiddenSections || []);
    if (hidden.has(key)) {
      hidden.delete(key);
    } else {
      hidden.add(key);
    }
    updateCustomizations({ hiddenSections: Array.from(hidden) });
  };

  const handleExportPdf = async () => {
    setExportingType('pdf');
    try {
      await downloadPdfReport({
        input: project.input,
        analysis,
        reportType,
        customizations: { ...customizations, template: activeTemplate },
        includeCoverPage,
        includeToc,
      });
      onRecordExport({
        projectId: project.id,
        projectTitle: docTitle,
        format: 'PDF',
        reportType,
        template: activeTemplate,
      });
      onNotify('success', `Downloaded ${REPORT_TYPE_META[reportType].shortLabel} A4 PDF`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setExportingType(null);
    }
  };

  const handleExportDocx = async () => {
    setExportingType('docx');
    try {
      await downloadDocxReport({
        input: project.input,
        analysis,
        reportType,
        customizations: { ...customizations, template: activeTemplate },
        includeCoverPage,
        includeToc,
      });
      onRecordExport({
        projectId: project.id,
        projectTitle: docTitle,
        format: 'DOCX',
        reportType,
        template: activeTemplate,
      });
      onNotify('success', `Downloaded ${REPORT_TYPE_META[reportType].shortLabel} DOCX`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'DOCX export failed');
    } finally {
      setExportingType(null);
    }
  };

  const handleShare = async () => {
    const url = await onToggleShare();
    if (url) {
      try {
        await navigator.clipboard.writeText(url);
        onNotify('success', 'Shareable read-only link enabled and copied to clipboard');
      } catch {
        onNotify('info', `Share link ready: ${url}`);
      }
    }
  };

  const renderPreviewSectionBody = (key: string) => {
    switch (key) {
      case 'executiveSummary':
        return (
          <div className="space-y-3">
            <p className="text-[11pt] leading-relaxed text-slate-800 whitespace-pre-wrap">
              {analysis.executiveSummary}
            </p>
            <div className="rounded border border-slate-200 bg-slate-50 p-3 text-[10pt]">
              <p className="font-semibold text-slate-900">
                Specification Readiness: {analysis.readinessAssessment.score}/100 (
                {analysis.readinessAssessment.level})
              </p>
              <p className="mt-1 text-slate-600 text-[9.5pt]">
                {analysis.readinessAssessment.explanation}
              </p>
            </div>
          </div>
        );

      case 'projectOverview':
        return (
          <div className="space-y-3 text-[10.5pt] leading-relaxed text-slate-800">
            <p className="whitespace-pre-wrap">{analysis.projectOverview}</p>
            {analysis.problemStatement && (
              <div>
                <h4 className="font-bold text-slate-900 mt-2 mb-1">Problem Statement</h4>
                <p>{analysis.problemStatement}</p>
              </div>
            )}
          </div>
        );

      case 'confirmedRequirements':
        return analysis.confirmedRequirements.length === 0 ? (
          <p className="text-[10pt] text-slate-500">No confirmed requirements yet.</p>
        ) : (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Requirement</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Description</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Priority</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {analysis.confirmedRequirements.map((r) => (
                <tr key={r.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {r.title}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {r.description}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{r.priority}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 text-slate-600 align-top">
                    {r.evidence}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'missingRequirements':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Missing Detail</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Why It Matters</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Importance</th>
              </tr>
            </thead>
            <tbody>
              {analysis.missingRequirements.map((m) => (
                <tr key={m.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {m.detail}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{m.reason}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {m.importance}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'ambiguousRequirements':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Statement</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Ambiguity</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Clarification</th>
              </tr>
            </thead>
            <tbody>
              {analysis.ambiguousRequirements.map((a) => (
                <tr key={a.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{a.statement}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{a.ambiguity}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {a.clarificationNeeded}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'contradictions':
        return analysis.contradictions.length === 0 ? (
          <p className="text-[10pt] text-slate-600">No conflicting statements detected.</p>
        ) : (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Statement A</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Statement B</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Resolution</th>
              </tr>
            </thead>
            <tbody>
              {analysis.contradictions.map((c) => (
                <tr key={c.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{c.statementA}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{c.statementB}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {c.resolutionNeeded}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'assumptions':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Assumption</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Rationale</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Risk If Wrong</th>
              </tr>
            </thead>
            <tbody>
              {analysis.assumptions.map((a) => (
                <tr key={a.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {a.assumption}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{a.rationale}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {a.riskIfWrong}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'functionalRequirements':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1.5 text-left">Code</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">Requirement</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">Specification</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">Priority</th>
              </tr>
            </thead>
            <tbody>
              {analysis.functionalRequirements.map((f) => (
                <tr key={f.id}>
                  <td className="border border-slate-200 px-2 py-1.5 font-mono align-top">
                    {f.code}
                  </td>
                  <td className="border border-slate-200 px-2 py-1.5 font-semibold align-top">
                    {f.title}
                  </td>
                  <td className="border border-slate-200 px-2 py-1.5 align-top">
                    {f.description}
                  </td>
                  <td className="border border-slate-200 px-2 py-1.5 align-top">{f.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'nonFunctionalRequirements':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Category</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Requirement</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Target Metric</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Priority</th>
              </tr>
            </thead>
            <tbody>
              {analysis.nonFunctionalRequirements.map((n) => (
                <tr key={n.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {n.category}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {n.requirement}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {n.targetMetric}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{n.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'userRoles':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Role</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Responsibilities</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Permissions</th>
              </tr>
            </thead>
            <tbody>
              {analysis.userRoles.map((u) => (
                <tr key={u.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {u.role}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {u.responsibilities}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {u.permissions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'technicalRecommendations':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Layer</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">
                  Recommendation (Advisory)
                </th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Rationale</th>
              </tr>
            </thead>
            <tbody>
              {analysis.technicalRecommendations.map((t) => (
                <tr key={t.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {t.layer}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {t.recommendation}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{t.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'coreModules':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Module</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Purpose</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Key Features</th>
              </tr>
            </thead>
            <tbody>
              {analysis.coreModules.map((m) => (
                <tr key={m.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {m.name}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{m.purpose}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {m.keyFeatures.join('; ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'userWorkflow':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1.5 text-left">Step</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Actor</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Action</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {analysis.userWorkflow.map((w) => (
                <tr key={w.id}>
                  <td className="border border-slate-200 px-2 py-1.5 font-mono align-top">
                    {w.stepNumber}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {w.actor}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{w.action}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{w.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'databaseRequirements':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Entity</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Attributes</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Relationships</th>
              </tr>
            </thead>
            <tbody>
              {analysis.databaseRequirements.map((d) => (
                <tr key={d.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {d.entity}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-mono text-[8.5pt] align-top">
                    {d.attributes.join(', ')}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {d.relationships}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'apiRequirements':
        return !analysis.apiRequirements?.length ? (
          <p className="text-[10pt] text-slate-500">No API endpoints defined.</p>
        ) : (
          <table className="w-full border-collapse text-[9pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1.5 text-left">Method</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Endpoint</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Purpose</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Auth</th>
              </tr>
            </thead>
            <tbody>
              {analysis.apiRequirements.map((api) => (
                <tr key={api.id}>
                  <td className="border border-slate-200 px-2 py-1.5 font-mono font-bold align-top">
                    {api.method}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-mono align-top">
                    {api.endpoint}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{api.purpose}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {api.authRequired}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'securityRequirements':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Area</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Requirement</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Priority</th>
              </tr>
            </thead>
            <tbody>
              {analysis.securityRequirements.map((s) => (
                <tr key={s.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {s.area}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {s.requirement}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{s.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'risks':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Category</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Risk</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Impact</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Mitigation</th>
              </tr>
            </thead>
            <tbody>
              {analysis.risks.map((r) => (
                <tr key={r.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {r.category}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{r.risk}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{r.impact}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {r.mitigation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'clientQuestions':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Category</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Question</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Client Answer</th>
              </tr>
            </thead>
            <tbody>
              {analysis.clientQuestions.map((q) => (
                <tr key={q.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{q.category}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-medium align-top">
                    {q.question}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 text-slate-600 align-top">
                    {q.answered && q.answer ? q.answer : 'Pending client response'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'projectScope':
        return (
          <div className="space-y-3 text-[9.5pt]">
            <div className="border border-slate-200 rounded p-2.5">
              <p className="font-bold text-slate-900">In Scope</p>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                {analysis.projectScope.inScope.map((i, idx) => (
                  <li key={idx}>{i}</li>
                ))}
              </ul>
            </div>
            <div className="border border-slate-200 rounded p-2.5">
              <p className="font-bold text-slate-900">Out of Scope</p>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                {analysis.projectScope.outOfScope.map((i, idx) => (
                  <li key={idx}>{i}</li>
                ))}
              </ul>
            </div>
            <div className="border border-slate-200 rounded p-2.5">
              <p className="font-bold text-slate-900">To Be Confirmed</p>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                {analysis.projectScope.toBeConfirmed.map((i, idx) => (
                  <li key={idx}>{i}</li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 'acceptanceCriteria':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1.5 text-left">Ref</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Criterion</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Verification</th>
              </tr>
            </thead>
            <tbody>
              {analysis.acceptanceCriteria.map((a) => (
                <tr key={a.id}>
                  <td className="border border-slate-200 px-2 py-1.5 font-mono align-top">
                    {a.reqRef}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">{a.criterion}</td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {a.verificationMethod}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'developmentMilestones':
        return (
          <table className="w-full border-collapse text-[9.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Phase</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Deliverables</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Dependencies</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left">Estimate</th>
              </tr>
            </thead>
            <tbody>
              {analysis.developmentMilestones.map((m) => (
                <tr key={m.id}>
                  <td className="border border-slate-200 px-2.5 py-1.5 font-semibold align-top">
                    {m.phase}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {m.deliverables.join('; ')}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {m.dependencies}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-1.5 align-top">
                    {m.durationEstimate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'finalProjectBrief':
        return (
          <div className="space-y-3 text-[10.5pt] leading-relaxed text-slate-800">
            <div className="rounded border border-slate-200 bg-slate-50 p-3.5 whitespace-pre-wrap">
              {analysis.finalProjectBrief}
            </div>
            {analysis.recommendedNextSteps.length > 0 && (
              <div>
                <h4 className="font-bold text-slate-900 mt-2 mb-1">Recommended Next Steps</h4>
                <ul className="list-disc pl-5 text-[10pt] space-y-0.5">
                  {analysis.recommendedNextSteps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  const renderEditorSection = () => {
    const k = selectedEditSection;
    const customHeading = customizations.sectionHeadingOverrides?.[k] || SECTION_LABELS[k] || k;
    const customNote = customizations.customNotes?.[k] || '';

    return (
      <div className="space-y-5">
        {/* Heading & Custom Note */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <label htmlFor="edit-section-heading" className="br-label">
              Section Heading Override
            </label>
            <input
              id="edit-section-heading"
              type="text"
              value={customHeading}
              onChange={(e) =>
                updateCustomizations({
                  sectionHeadingOverrides: {
                    ...customizations.sectionHeadingOverrides,
                    [k]: e.target.value,
                  },
                })
              }
              className="br-input"
            />
          </div>
          <div>
            <label htmlFor="edit-section-note" className="br-label">
              Custom Author Note (appears in exported report)
            </label>
            <input
              id="edit-section-note"
              type="text"
              value={customNote}
              onChange={(e) =>
                updateCustomizations({
                  customNotes: {
                    ...customizations.customNotes,
                    [k]: e.target.value,
                  },
                })
              }
              placeholder="Optional note for client or engineering team..."
              className="br-input"
            />
          </div>
        </div>

        {/* Section-specific editable fields & tables */}
        {(k === 'executiveSummary' ||
          k === 'projectOverview' ||
          k === 'finalProjectBrief') && (
          <div className="space-y-4">
            <label htmlFor="edit-section-content" className="br-label">
              Section Content
            </label>
            <textarea
              id="edit-section-content"
              rows={8}
              value={String((analysis as unknown as Record<string, unknown>)[k] ?? '')}
              onChange={(e) => updateAnalysis({ [k]: e.target.value } as Partial<AnalysisData>)}
              className="br-input leading-relaxed"
            />
            {k === 'projectOverview' && (
              <div>
                <label htmlFor="edit-problem-statement" className="br-label">
                  Problem Statement
                </label>
                <textarea
                  id="edit-problem-statement"
                  rows={4}
                  value={analysis.problemStatement}
                  onChange={(e) => updateAnalysis({ problemStatement: e.target.value })}
                  className="br-input"
                />
              </div>
            )}
          </div>
        )}

        {k === 'confirmedRequirements' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Editable Confirmed Requirements Table ({analysis.confirmedRequirements.length} rows)
              </span>
              <button
                type="button"
                onClick={() =>
                  updateAnalysis({
                    confirmedRequirements: [
                      ...analysis.confirmedRequirements,
                      {
                        id: `cr-${Date.now()}`,
                        title: 'New Requirement',
                        description: '',
                        priority: 'Medium',
                        evidence: 'Confirmed by stakeholder',
                      },
                    ],
                  })
                }
                className="br-btn-primary px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
              </button>
            </div>
            {analysis.confirmedRequirements.map((row, idx) => (
              <div
                key={row.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3"
              >
                <input
                  type="text"
                  aria-label="Requirement title"
                  value={row.title}
                  placeholder="Title"
                  onChange={(e) => {
                    const next = [...analysis.confirmedRequirements];
                    next[idx] = { ...row, title: e.target.value };
                    updateAnalysis({ confirmedRequirements: next });
                  }}
                  className="md:col-span-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2447A8] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Requirement description"
                  value={row.description}
                  placeholder="Description"
                  onChange={(e) => {
                    const next = [...analysis.confirmedRequirements];
                    next[idx] = { ...row, description: e.target.value };
                    updateAnalysis({ confirmedRequirements: next });
                  }}
                  className="md:col-span-4 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2447A8] focus:outline-none"
                />
                <select
                  aria-label="Requirement priority"
                  value={row.priority}
                  onChange={(e) => {
                    const next = [...analysis.confirmedRequirements];
                    next[idx] = { ...row, priority: e.target.value as Priority };
                    updateAnalysis({ confirmedRequirements: next });
                  }}
                  className="md:col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                >
                  <option value="Critical" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Critical</option>
                  <option value="High" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">High</option>
                  <option value="Medium" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Medium</option>
                  <option value="Low" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Low</option>
                </select>
                <input
                  type="text"
                  aria-label="Requirement evidence"
                  value={row.evidence}
                  placeholder="Evidence"
                  onChange={(e) => {
                    const next = [...analysis.confirmedRequirements];
                    next[idx] = { ...row, evidence: e.target.value };
                    updateAnalysis({ confirmedRequirements: next });
                  }}
                  className="md:col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2447A8] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Delete requirement row"
                  onClick={() =>
                    updateAnalysis({
                      confirmedRequirements: analysis.confirmedRequirements.filter(
                        (_, i) => i !== idx
                      ),
                    })
                  }
                  className="md:col-span-1 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#B42318] dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {k === 'missingRequirements' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Editable Missing Requirements ({analysis.missingRequirements.length} rows)
              </span>
              <button
                type="button"
                onClick={() =>
                  updateAnalysis({
                    missingRequirements: [
                      ...analysis.missingRequirements,
                      {
                        id: `mr-${Date.now()}`,
                        detail: 'New Missing Detail',
                        reason: '',
                        importance: 'High',
                      },
                    ],
                  })
                }
                className="br-btn-primary px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
              </button>
            </div>
            {analysis.missingRequirements.map((row, idx) => (
              <div
                key={row.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3"
              >
                <input
                  type="text"
                  aria-label="Missing detail"
                  value={row.detail}
                  onChange={(e) => {
                    const next = [...analysis.missingRequirements];
                    next[idx] = { ...row, detail: e.target.value };
                    updateAnalysis({ missingRequirements: next });
                  }}
                  className="md:col-span-4 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Missing detail reason"
                  value={row.reason}
                  onChange={(e) => {
                    const next = [...analysis.missingRequirements];
                    next[idx] = { ...row, reason: e.target.value };
                    updateAnalysis({ missingRequirements: next });
                  }}
                  className="md:col-span-5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <select
                  aria-label="Missing detail importance"
                  value={row.importance}
                  onChange={(e) => {
                    const next = [...analysis.missingRequirements];
                    next[idx] = { ...row, importance: e.target.value as Priority };
                    updateAnalysis({ missingRequirements: next });
                  }}
                  className="md:col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                >
                  <option value="Critical" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Critical</option>
                  <option value="High" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">High</option>
                  <option value="Medium" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Medium</option>
                  <option value="Low" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Low</option>
                </select>
                <button
                  type="button"
                  aria-label="Delete missing requirement row"
                  onClick={() =>
                    updateAnalysis({
                      missingRequirements: analysis.missingRequirements.filter((_, i) => i !== idx),
                    })
                  }
                  className="md:col-span-1 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#B42318] dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {k === 'functionalRequirements' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Editable Functional Requirements ({analysis.functionalRequirements.length} rows)
              </span>
              <button
                type="button"
                onClick={() =>
                  updateAnalysis({
                    functionalRequirements: [
                      ...analysis.functionalRequirements,
                      {
                        id: `fr-${Date.now()}`,
                        code: `FR-${String(analysis.functionalRequirements.length + 1).padStart(2, '0')}`,
                        title: 'New Feature',
                        description: '',
                        priority: 'Medium',
                        dependencies: [],
                      },
                    ],
                  })
                }
                className="br-btn-primary px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
              </button>
            </div>
            {analysis.functionalRequirements.map((row, idx) => (
              <div
                key={row.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3"
              >
                <input
                  type="text"
                  aria-label="Functional requirement code"
                  value={row.code}
                  onChange={(e) => {
                    const next = [...analysis.functionalRequirements];
                    next[idx] = { ...row, code: e.target.value };
                    updateAnalysis({ functionalRequirements: next });
                  }}
                  className="md:col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Functional requirement title"
                  value={row.title}
                  onChange={(e) => {
                    const next = [...analysis.functionalRequirements];
                    next[idx] = { ...row, title: e.target.value };
                    updateAnalysis({ functionalRequirements: next });
                  }}
                  className="md:col-span-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Functional requirement description"
                  value={row.description}
                  onChange={(e) => {
                    const next = [...analysis.functionalRequirements];
                    next[idx] = { ...row, description: e.target.value };
                    updateAnalysis({ functionalRequirements: next });
                  }}
                  className="md:col-span-4 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <select
                  aria-label="Functional requirement priority"
                  value={row.priority}
                  onChange={(e) => {
                    const next = [...analysis.functionalRequirements];
                    next[idx] = { ...row, priority: e.target.value as Priority };
                    updateAnalysis({ functionalRequirements: next });
                  }}
                  className="md:col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                >
                  <option value="Critical" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Critical</option>
                  <option value="High" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">High</option>
                  <option value="Medium" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Medium</option>
                  <option value="Low" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Low</option>
                </select>
                <button
                  type="button"
                  aria-label="Delete functional requirement row"
                  onClick={() =>
                    updateAnalysis({
                      functionalRequirements: analysis.functionalRequirements.filter(
                        (_, i) => i !== idx
                      ),
                    })
                  }
                  className="md:col-span-1 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#B42318] dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {k === 'developmentMilestones' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Editable Development Milestones ({analysis.developmentMilestones.length} phases)
              </span>
              <button
                type="button"
                onClick={() =>
                  updateAnalysis({
                    developmentMilestones: [
                      ...analysis.developmentMilestones,
                      {
                        id: `dm-${Date.now()}`,
                        phase: `Phase ${analysis.developmentMilestones.length + 1}`,
                        deliverables: ['Deliverable'],
                        dependencies: 'None',
                        durationEstimate: 'TBD',
                      },
                    ],
                  })
                }
                className="br-btn-primary px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Phase</span>
              </button>
            </div>
            {analysis.developmentMilestones.map((row, idx) => (
              <div
                key={row.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3"
              >
                <input
                  type="text"
                  aria-label="Milestone phase"
                  value={row.phase}
                  onChange={(e) => {
                    const next = [...analysis.developmentMilestones];
                    next[idx] = { ...row, phase: e.target.value };
                    updateAnalysis({ developmentMilestones: next });
                  }}
                  className="md:col-span-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Milestone deliverables"
                  value={row.deliverables.join('; ')}
                  onChange={(e) => {
                    const next = [...analysis.developmentMilestones];
                    next[idx] = {
                      ...row,
                      deliverables: e.target.value.split(';').map((s) => s.trim()).filter(Boolean),
                    };
                    updateAnalysis({ developmentMilestones: next });
                  }}
                  className="md:col-span-4 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Milestone dependencies"
                  value={row.dependencies}
                  onChange={(e) => {
                    const next = [...analysis.developmentMilestones];
                    next[idx] = { ...row, dependencies: e.target.value };
                    updateAnalysis({ developmentMilestones: next });
                  }}
                  className="md:col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Milestone duration estimate"
                  value={row.durationEstimate}
                  onChange={(e) => {
                    const next = [...analysis.developmentMilestones];
                    next[idx] = { ...row, durationEstimate: e.target.value };
                    updateAnalysis({ developmentMilestones: next });
                  }}
                  className="md:col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Delete milestone phase"
                  onClick={() =>
                    updateAnalysis({
                      developmentMilestones: analysis.developmentMilestones.filter(
                        (_, i) => i !== idx
                      ),
                    })
                  }
                  className="md:col-span-1 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#B42318] dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {k === 'projectScope' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['inScope', 'outOfScope', 'toBeConfirmed'] as const).map((scopeKey) => (
              <div key={scopeKey}>
                <label htmlFor={`scope-${scopeKey}`} className="br-label mb-1.5">
                  {scopeKey === 'inScope'
                    ? 'In Scope (one per line)'
                    : scopeKey === 'outOfScope'
                    ? 'Out of Scope (one per line)'
                    : 'To Be Confirmed (one per line)'}
                </label>
                <textarea
                  id={`scope-${scopeKey}`}
                  rows={6}
                  value={analysis.projectScope[scopeKey].join('\n')}
                  onChange={(e) =>
                    updateAnalysis({
                      projectScope: {
                        ...analysis.projectScope,
                        [scopeKey]: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                      },
                    })
                  }
                  className="br-input text-xs leading-relaxed"
                />
              </div>
            ))}
          </div>
        )}

        {![
          'executiveSummary',
          'projectOverview',
          'finalProjectBrief',
          'confirmedRequirements',
          'missingRequirements',
          'functionalRequirements',
          'developmentMilestones',
          'projectScope',
        ].includes(k) && (
          <div className="space-y-2">
            <label htmlFor="edit-json-section" className="br-label">
              Structured JSON Editor for {SECTION_LABELS[k] || k}
            </label>
            <textarea
              id="edit-json-section"
              rows={10}
              defaultValue={JSON.stringify(
                (analysis as unknown as Record<string, unknown>)[k],
                null,
                2
              )}
              onBlur={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  updateAnalysis({ [k]: parsed } as Partial<AnalysisData>);
                } catch {
                  onNotify('error', 'Invalid JSON syntax — edit reverted on blur');
                }
              }}
              className="br-input font-mono text-xs"
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Toolbar (hidden in print) */}
      <div className="no-print br-card p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* 5-Mode Report Type Switcher */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1">
              {(Object.keys(REPORT_TYPE_META) as ReportType[]).map((modeKey) => (
                <button
                  key={modeKey}
                  type="button"
                  title={REPORT_TYPE_META[modeKey].description}
                  onClick={() => {
                    setReportType(modeKey);
                    setCurrentPageIdx(0);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    reportType === modeKey
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {REPORT_TYPE_META[modeKey].shortLabel}
                </button>
              ))}
            </div>

            {/* Preview vs Edit Switcher */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  mode === 'preview'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>A4 Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  mode === 'edit'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Document</span>
              </button>
            </div>

            {/* Report Template Selector */}
            <select
              aria-label="Report Template"
              value={activeTemplate}
              onChange={(e) =>
                updateCustomizations({ template: e.target.value as ReportTemplate })
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
            >
              <option value="minimal">Template: Minimal Professional</option>
              <option value="corporate">Template: Corporate Business</option>
              <option value="developer">Template: Developer Technical</option>
            </select>
          </div>

          {/* Export & Save Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveProject}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                hasUnsavedChanges
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              <span>{hasUnsavedChanges ? 'Save Changes*' : 'Saved'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="br-btn-secondary px-3 py-2 text-xs whitespace-nowrap"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>{project.shareEnabled ? 'Copy Share Link' : 'Share Link'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                downloadMarkdownReport({
                  input: project.input,
                  analysis,
                  reportType,
                  customizations,
                });
                onRecordExport({
                  projectId: project.id,
                  projectTitle: docTitle,
                  format: 'Markdown',
                  reportType,
                  template: activeTemplate,
                });
                onNotify('success', 'Downloaded Markdown report');
              }}
              className="br-btn-secondary px-3 py-2 text-xs whitespace-nowrap"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>MD</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onRecordExport({
                  projectId: project.id,
                  projectTitle: docTitle,
                  format: 'Print',
                  reportType,
                  template: activeTemplate,
                });
                window.print();
              }}
              className="br-btn-secondary px-3 py-2 text-xs whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print A4</span>
            </button>

            <button
              type="button"
              disabled={exportingType === 'docx'}
              onClick={handleExportDocx}
              className="br-btn-secondary px-3.5 py-2 text-xs disabled:opacity-50 whitespace-nowrap"
            >
              {exportingType === 'docx' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3.5 w-3.5" />
              )}
              <span>Download DOCX</span>
            </button>

            <button
              type="button"
              disabled={exportingType === 'pdf'}
              onClick={handleExportPdf}
              className="br-btn-primary px-4 py-2 text-xs disabled:opacity-50 whitespace-nowrap"
            >
              {exportingType === 'pdf' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* Preview Controls */}
        {mode === 'preview' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-900 dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={includeCoverPage}
                  onChange={(e) => setIncludeCoverPage(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-[#2447A8]"
                />
                <span>Cover Page</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-900 dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={includeToc}
                  onChange={(e) => setIncludeToc(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-[#2447A8]"
                />
                <span>Table of Contents</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-900 dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={showAllPages}
                  onChange={(e) => setShowAllPages(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-[#2447A8]"
                />
                <span>Show All Pages</span>
              </label>
            </div>

            <div className="flex items-center gap-3">
              {!showAllPages && previewPages.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={currentPageIdx <= 0}
                    onClick={() => setCurrentPageIdx((i) => Math.max(0, i - 1))}
                    className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    Page {currentPageIdx + 1} / {previewPages.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={currentPageIdx >= previewPages.length - 1}
                    onClick={() =>
                      setCurrentPageIdx((i) => Math.min(previewPages.length - 1, i + 1))
                    }
                    className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(65, z - 10))}
                  aria-label="Zoom out"
                  className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono tabular-nums w-10 text-center text-slate-900 dark:text-slate-100">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(130, z + 10))}
                  aria-label="Zoom in"
                  className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Document Editor Mode */}
      {mode === 'edit' && (
        <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Document Metadata & Section Reordering */}
          <div className="lg:col-span-4 space-y-4">
            <div className="br-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Document Details
                </h2>
                <button
                  type="button"
                  onClick={onRestoreOriginal}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore AI Content</span>
                </button>
              </div>
              <div>
                <label htmlFor="doc-report-title" className="br-label">
                  Report Title
                </label>
                <input
                  id="doc-report-title"
                  type="text"
                  value={docTitle}
                  onChange={(e) => {
                    updateAnalysis({ projectTitle: e.target.value });
                    updateCustomizations({ reportTitleOverride: e.target.value });
                  }}
                  className="br-input py-1.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="doc-client-name" className="br-label">
                    Client Name
                  </label>
                  <input
                    id="doc-client-name"
                    type="text"
                    value={customizations.clientName || ''}
                    onChange={(e) => updateCustomizations({ clientName: e.target.value })}
                    placeholder="Client / Org"
                    className="br-input px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="doc-version-label" className="br-label">
                    Version
                  </label>
                  <input
                    id="doc-version-label"
                    type="text"
                    value={customizations.versionLabel || 'v1.0'}
                    onChange={(e) => updateCustomizations({ versionLabel: e.target.value })}
                    className="br-input px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="doc-prepared-by" className="br-label">
                  Prepared By
                </label>
                <input
                  id="doc-prepared-by"
                  type="text"
                  value={customizations.authorName || settings.displayName}
                  onChange={(e) => updateCustomizations({ authorName: e.target.value })}
                  className="br-input px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="br-card p-3 space-y-1">
              <p className="px-2 pb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Sections &amp; Visibility ({REPORT_TYPE_META[reportType].shortLabel})
              </p>
              {allModeSections.map((key) => {
                const isHidden = customizations.hiddenSections?.includes(key);
                const isSelected = selectedEditSection === key;
                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-[#2447A8] dark:bg-[#3B66DF] text-white font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    } ${isHidden ? 'opacity-60' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEditSection(key)}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {customizations.sectionHeadingOverrides?.[key] || SECTION_LABELS[key] || key}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility(key)}
                      title={isHidden ? 'Show section in export' : 'Hide section from export'}
                      aria-label={isHidden ? 'Show section in export' : 'Hide section from export'}
                      className={`p-0.5 cursor-pointer ${
                        isSelected
                          ? 'text-white/80 hover:text-white'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(key, -1)}
                      title="Move up"
                      aria-label="Move section up"
                      className={`p-0.5 cursor-pointer ${
                        isSelected
                          ? 'text-white/80 hover:text-white'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(key, 1)}
                      title="Move down"
                      aria-label="Move section down"
                      className={`p-0.5 cursor-pointer ${
                        isSelected
                          ? 'text-white/80 hover:text-white'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Section Editor */}
          <div className="lg:col-span-8 br-card p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
              Editing: {SECTION_LABELS[selectedEditSection] || selectedEditSection}
            </h2>
            {renderEditorSection()}
          </div>
        </div>
      )}

      {/* A4 Paginated Document Preview (and Direct Print target) */}
      <div className={`${mode === 'edit' ? 'hidden print:block' : 'block'}`}>
        <div className="print-only-container flex flex-col items-center gap-6 overflow-x-auto pb-8">
          {(showAllPages ? previewPages : previewPages.slice(currentPageIdx, currentPageIdx + 1)).map(
            (page, pageNumOffset) => {
              const displayPageNum = showAllPages ? pageNumOffset + 1 : currentPageIdx + 1;
              return (
                <article
                  key={page.id}
                  style={{
                    width: '794px',
                    minHeight: '1123px',
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'top center',
                    marginBottom: zoom < 100 ? `${(zoom / 100 - 1) * 1123}px` : undefined,
                  }}
                  className={`a4-print-page bg-white text-slate-900 border border-slate-200 shadow-sm px-14 py-12 flex flex-col justify-between ${
                    pageNumOffset > 0 ? 'print-break-before' : ''
                  }`}
                >
                  {/* Running Header (except cover) */}
                  <div>
                    {page.kind !== 'cover' && (
                      <div className="flex items-center justify-between text-[8.5pt] text-slate-500 pb-4 mb-6 border-b border-slate-200">
                        <span className="truncate max-w-[65%]">{docTitle}</span>
                        <span>{reportLabel}</span>
                      </div>
                    )}

                    {/* Cover Page */}
                    {page.kind === 'cover' && (
                      <div className="min-h-[920px] flex flex-col justify-between py-6">
                        <div
                          className={`font-display text-lg font-bold ${
                            activeTemplate === 'corporate'
                              ? 'text-[#193987]'
                              : activeTemplate === 'developer'
                              ? 'text-[#172033] font-mono'
                              : 'text-[#2447A8]'
                          }`}
                        >
                          BriefReady
                        </div>

                        <div>
                          <p
                            className={`text-[10pt] font-bold tracking-wider uppercase mb-3 ${
                              activeTemplate === 'corporate'
                                ? 'text-[#193987]'
                                : activeTemplate === 'developer'
                                ? 'text-[#2447A8] font-mono'
                                : 'text-[#2447A8]'
                            }`}
                          >
                            {reportLabel}
                          </p>
                          <h1 className="font-display text-4xl font-bold text-slate-950 leading-tight">
                            {docTitle}
                          </h1>
                          <p className="mt-4 text-sm leading-relaxed text-slate-600 max-w-xl">
                            {analysis.executiveSummary.slice(0, 280)}
                            {analysis.executiveSummary.length > 280 ? '...' : ''}
                          </p>

                          <table className="w-full border-collapse mt-10 text-xs">
                            <tbody>
                              <tr className="border-y border-slate-200">
                                <td className="py-2.5 pr-4 font-semibold text-slate-500 w-44">
                                  Document Type
                                </td>
                                <td className="py-2.5 text-slate-900">{reportLabel}</td>
                              </tr>
                              <tr className="border-b border-slate-200">
                                <td className="py-2.5 pr-4 font-semibold text-slate-500">
                                  Category
                                </td>
                                <td className="py-2.5 text-slate-900">
                                  {project.input.category}
                                </td>
                              </tr>
                              <tr className="border-b border-slate-200">
                                <td className="py-2.5 pr-4 font-semibold text-slate-500">
                                  Language
                                </td>
                                <td className="py-2.5 text-slate-900">
                                  {project.input.language}
                                </td>
                              </tr>
                              {customizations.clientName && (
                                <tr className="border-b border-slate-200">
                                  <td className="py-2.5 pr-4 font-semibold text-slate-500">
                                    Prepared For
                                  </td>
                                  <td className="py-2.5 text-slate-900">
                                    {customizations.clientName}
                                  </td>
                                </tr>
                              )}
                              <tr className="border-b border-slate-200">
                                <td className="py-2.5 pr-4 font-semibold text-slate-500">
                                  Prepared By
                                </td>
                                <td className="py-2.5 text-slate-900">
                                  {customizations.authorName || settings.displayName}
                                </td>
                              </tr>
                              <tr className="border-b border-slate-200">
                                <td className="py-2.5 pr-4 font-semibold text-slate-500">
                                  Version &amp; Date
                                </td>
                                <td className="py-2.5 text-slate-900">
                                  {versionLabel} · {dateStr}
                                </td>
                              </tr>
                              <tr className="border-b border-slate-200">
                                <td className="py-2.5 pr-4 font-semibold text-slate-500">
                                  Readiness Score
                                </td>
                                <td className="py-2.5 text-slate-900 font-mono">
                                  {analysis.readinessAssessment.score}/100 (
                                  {analysis.readinessAssessment.level})
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div className="border-t border-slate-200 pt-3 flex justify-between text-[9pt] text-slate-500">
                          <span>Generated with BriefReady</span>
                          <span>
                            {versionLabel} · {dateStr}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Table of Contents */}
                    {page.kind === 'toc' && (
                      <div>
                        <h2
                          className={`font-display text-xl font-bold text-slate-950 pb-2 border-b-2 mb-5 ${
                            activeTemplate === 'corporate'
                              ? 'border-[#193987]'
                              : activeTemplate === 'developer'
                              ? 'border-[#172033]'
                              : 'border-[#2447A8]'
                          }`}
                        >
                          Table of Contents
                        </h2>
                        <ul className="divide-y divide-dotted divide-slate-300 text-sm">
                          {orderedSections.map((key, idx) => (
                            <li key={key} className="py-2.5 text-slate-800">
                              {getHeading(key, idx)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Content Sections */}
                    {page.kind === 'sections' && (
                      <div className="space-y-8">
                        {page.sectionKeys.map((key) => {
                          const globalIdx = orderedSections.indexOf(key);
                          const note = customizations.customNotes?.[key]?.trim();
                          return (
                            <section key={key} className="space-y-3">
                              <h2
                                className={`font-display text-base font-bold text-slate-950 pb-1.5 border-b ${
                                  activeTemplate === 'corporate'
                                    ? 'border-blue-900'
                                    : activeTemplate === 'developer'
                                    ? 'border-slate-800 font-mono'
                                    : 'border-slate-300'
                                }`}
                              >
                                {getHeading(key, globalIdx)}
                              </h2>
                              {renderPreviewSectionBody(key)}
                              {note && (
                                <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[9.5pt] text-slate-700">
                                  <strong>Author Note:</strong> {note}
                                </div>
                              )}
                            </section>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Running Footer */}
                  {page.kind !== 'cover' && (
                    <div className="flex items-center justify-between text-[8.5pt] text-slate-500 pt-4 mt-8 border-t border-slate-200">
                      <span>BriefReady Documentation Studio</span>
                      <span className="font-mono tabular-nums">
                        Page {displayPageNum} of {previewPages.length}
                      </span>
                    </div>
                  )}
                </article>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}
