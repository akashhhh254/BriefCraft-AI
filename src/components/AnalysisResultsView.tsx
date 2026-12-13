import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  MessageSquareMore,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import type { AnalysisData, Priority, ProjectRecord } from '../types/briefready';
import { DEFAULT_SECTION_ORDER, SECTION_LABELS } from '../types/briefready';

interface AnalysisResultsViewProps {
  project: ProjectRecord;
  isRegeneratingSection: string | null;
  onRegenerateSection: (sectionKey: string) => void;
  onSaveProject: () => void;
  onNavigateQuestions: () => void;
  onNavigateReport: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

function PriorityText({ value }: { value: Priority | string }) {
  const cls =
    value === 'Critical'
      ? 'text-red-700 dark:text-red-400'
      : value === 'High'
      ? 'text-amber-700 dark:text-amber-400'
      : value === 'Low'
      ? 'text-slate-500 dark:text-slate-400'
      : 'text-blue-700 dark:text-blue-400';
  return <span className={`text-xs font-semibold whitespace-nowrap ${cls}`}>{value}</span>;
}

export function AnalysisResultsView({
  project,
  isRegeneratingSection,
  onRegenerateSection,
  onSaveProject,
  onNavigateQuestions,
  onNavigateReport,
  onNotify,
}: AnalysisResultsViewProps) {
  const [activeSection, setActiveSection] = useState<string>('executiveSummary');
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const analysis = project.analysis;
  if (!analysis) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-sm font-medium text-slate-900 dark:text-white">
          This project is currently a draft without AI analysis results.
        </p>
      </div>
    );
  }

  const getSectionCount = (key: string): number | null => {
    const val = (analysis as unknown as Record<string, unknown>)[key];
    if (Array.isArray(val)) return val.length;
    if (key === 'projectScope') {
      return (
        analysis.projectScope.inScope.length +
        analysis.projectScope.outOfScope.length +
        analysis.projectScope.toBeConfirmed.length
      );
    }
    return null;
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
      onNotify('success', 'Copied to clipboard');
    } catch {
      onNotify('error', 'Clipboard copy failed');
    }
  };

  const copyCurrentSection = () => {
    const val = (analysis as unknown as Record<string, unknown>)[activeSection];
    const formatted =
      typeof val === 'string' ? val : JSON.stringify(val, null, 2);
    copyText(activeSection, `${SECTION_LABELS[activeSection]}\n\n${formatted}`);
  };

  const copyAllResults = () => {
    copyText('all', JSON.stringify(analysis, null, 2));
  };

  const renderSection = (key: string, a: AnalysisData) => {
    switch (key) {
      case 'executiveSummary':
        return (
          <div className="space-y-6">
            <p className="text-sm lg:text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {a.executiveSummary}
            </p>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Transparent Specification Readiness
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {a.readinessAssessment.score}/100 · {a.readinessAssessment.level}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {a.readinessAssessment.explanation}
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {a.readinessAssessment.criteria.map((c) => (
                  <div
                    key={c.label}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-slate-800 dark:text-slate-200">
                      <span>{c.label}</span>
                      <span className="font-mono tabular-nums">
                        {c.score}/{c.maxScore}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-700 dark:bg-blue-500 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.round((c.score / c.maxScore) * 100))}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {c.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'projectOverview':
        return (
          <div className="space-y-5">
            <p className="text-sm lg:text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {a.projectOverview}
            </p>
            {a.problemStatement && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Problem Statement
                </h3>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {a.problemStatement}
                </p>
              </div>
            )}
          </div>
        );

      case 'confirmedRequirements':
        return a.confirmedRequirements.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No explicit requirements were confirmed directly from the input.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Requirement</th>
                  <th className="py-2.5 pr-4 font-semibold">Description</th>
                  <th className="py-2.5 pr-4 font-semibold">Priority</th>
                  <th className="py-2.5 font-semibold">Input Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.confirmedRequirements.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white align-top">
                      {r.title}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">
                      {r.description}
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <PriorityText value={r.priority} />
                    </td>
                    <td className="py-3 text-xs text-slate-500 dark:text-slate-400 align-top">
                      {r.evidence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'missingRequirements':
        return a.missingRequirements.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No missing critical details detected.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {a.missingRequirements.map((m) => (
              <div key={m.id} className="py-3.5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{m.detail}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {m.reason}
                  </p>
                </div>
                <PriorityText value={m.importance} />
              </div>
            ))}
          </div>
        );

      case 'ambiguousRequirements':
        return a.ambiguousRequirements.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No ambiguous statements flagged.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {a.ambiguousRequirements.map((item) => (
              <div key={item.id} className="py-3.5 space-y-1.5">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    “{item.statement}”
                  </p>
                  <PriorityText value={item.priority} />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <strong>Ambiguity:</strong> {item.ambiguity}
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-400">
                  <strong>Clarification needed:</strong> {item.clarificationNeeded}
                </p>
              </div>
            ))}
          </div>
        );

      case 'contradictions':
        return a.contradictions.length === 0 ? (
          <div className="flex items-center gap-2.5 text-sm text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>No conflicting requirements or contradictions detected in this request.</span>
          </div>
        ) : (
          <div className="space-y-4">
            {a.contradictions.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/30 p-4 space-y-2 text-sm"
              >
                <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-xs">
                  <AlertCircle className="h-4 w-4" />
                  <span>Contradiction Detected</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  <strong>Statement A:</strong> {c.statementA}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  <strong>Statement B:</strong> {c.statementB}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <strong>Conflict:</strong> {c.conflictExplanation}
                </p>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  <strong>Resolution:</strong> {c.resolutionNeeded}
                </p>
              </div>
            ))}
          </div>
        );

      case 'assumptions':
        return a.assumptions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No assumptions recorded.</p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
              Assumptions require client verification and are never treated as confirmed decisions.
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {a.assumptions.map((item) => (
                <div key={item.id} className="py-3 space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.assumption}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <strong>Rationale:</strong> {item.rationale}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <strong>Risk if incorrect:</strong> {item.riskIfWrong}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'functionalRequirements':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">Code</th>
                  <th className="py-2.5 pr-4 font-semibold">Title</th>
                  <th className="py-2.5 pr-4 font-semibold">Specification</th>
                  <th className="py-2.5 pr-4 font-semibold">Priority</th>
                  <th className="py-2.5 font-semibold">Dependencies</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.functionalRequirements.map((f) => (
                  <tr key={f.id}>
                    <td className="py-3 pr-3 font-mono text-xs text-slate-500 align-top">
                      {f.code}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white align-top">
                      {f.title}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">
                      {f.description}
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <PriorityText value={f.priority} />
                    </td>
                    <td className="py-3 text-xs text-slate-500 align-top">
                      {f.dependencies.join(', ') || 'None'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'nonFunctionalRequirements':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Requirement</th>
                  <th className="py-2.5 pr-4 font-semibold">Target Metric</th>
                  <th className="py-2.5 font-semibold">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.nonFunctionalRequirements.map((n) => (
                  <tr key={n.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white align-top">
                      {n.category}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">
                      {n.requirement}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500 align-top">{n.targetMetric}</td>
                    <td className="py-3 align-top">
                      <PriorityText value={n.priority} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'userRoles':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Role</th>
                  <th className="py-2.5 pr-4 font-semibold">Responsibilities</th>
                  <th className="py-2.5 font-semibold">Permissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.userRoles.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white align-top">
                      {u.role}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">
                      {u.responsibilities}
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300 align-top">
                      {u.permissions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'technicalRecommendations':
        return (
          <div className="space-y-3">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Advisory Recommendations Only — not yet confirmed by the client.
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {a.technicalRecommendations.map((t) => (
                <div key={t.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {t.layer}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Recommended Option
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t.recommendation}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{t.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'coreModules':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {a.coreModules.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-2"
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{m.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{m.purpose}</p>
                <ul className="list-disc pl-4 text-xs text-slate-700 dark:text-slate-300 space-y-0.5">
                  {m.keyFeatures.map((kf, i) => (
                    <li key={i}>{kf}</li>
                  ))}
                </ul>
                {m.dependencies.length > 0 && (
                  <p className="text-[11px] text-slate-500">
                    Dependencies: {m.dependencies.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        );

      case 'userWorkflow':
        return (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {a.userWorkflow.map((w) => (
              <div key={w.id} className="py-3 flex items-start gap-4">
                <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 pt-0.5 tabular-nums">
                  {String(w.stepNumber).padStart(2, '0')}
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    <span className="text-slate-500 dark:text-slate-400">{w.actor}:</span>{' '}
                    {w.action}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Outcome: {w.outcome}
                  </p>
                </div>
              </div>
            ))}
          </div>
        );

      case 'databaseRequirements':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Entity</th>
                  <th className="py-2.5 pr-4 font-semibold">Attributes</th>
                  <th className="py-2.5 font-semibold">Relationships</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.databaseRequirements.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white align-top">
                      {d.entity}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-300 align-top">
                      {d.attributes.join(', ')}
                    </td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-400 align-top">
                      {d.relationships}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'securityRequirements':
        return (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {a.securityRequirements.map((s) => (
              <div key={s.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{s.area}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {s.requirement}
                  </p>
                </div>
                <PriorityText value={s.priority} />
              </div>
            ))}
          </div>
        );

      case 'risks':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Risk</th>
                  <th className="py-2.5 pr-4 font-semibold">Impact</th>
                  <th className="py-2.5 font-semibold">Mitigation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.risks.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white align-top">
                      {r.category}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">
                      {r.risk}
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <PriorityText value={r.impact} />
                    </td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-400 align-top">
                      {r.mitigation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'clientQuestions':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {a.clientQuestions.filter((q) => q.answered).length} of {a.clientQuestions.length}{' '}
                questions answered. Use the interactive Questions workspace to record replies and
                re-analyze.
              </p>
              <button
                type="button"
                onClick={onNavigateQuestions}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
              >
                <MessageSquareMore className="h-3.5 w-3.5" />
                <span>Open Interactive Questions</span>
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {a.clientQuestions.map((q) => (
                <div key={q.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {q.category} · {q.answered ? 'Answered' : 'Open'}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">
                      {q.question}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{q.reason}</p>
                    {q.answer && (
                      <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                        Answer: {q.answer}
                      </p>
                    )}
                  </div>
                  <PriorityText value={q.priority} />
                </div>
              ))}
            </div>
          </div>
        );

      case 'projectScope':
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                In Scope
              </h3>
              <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {a.projectScope.inScope.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Out of Scope
              </h3>
              <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {a.projectScope.outOfScope.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                To Be Confirmed
              </h3>
              <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {a.projectScope.toBeConfirmed.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 'acceptanceCriteria':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">Ref</th>
                  <th className="py-2.5 pr-4 font-semibold">Criterion</th>
                  <th className="py-2.5 font-semibold">Verification Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.acceptanceCriteria.map((ac) => (
                  <tr key={ac.id}>
                    <td className="py-3 pr-3 font-mono text-xs text-slate-500 align-top">
                      {ac.reqRef}
                    </td>
                    <td className="py-3 pr-4 text-slate-800 dark:text-slate-200 align-top">
                      {ac.criterion}
                    </td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-400 align-top">
                      {ac.verificationMethod}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'developmentMilestones':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Phase</th>
                  <th className="py-2.5 pr-4 font-semibold">Deliverables</th>
                  <th className="py-2.5 pr-4 font-semibold">Dependencies</th>
                  <th className="py-2.5 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {a.developmentMilestones.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white align-top">
                      {m.phase}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">
                      {m.deliverables.join('; ')}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500 align-top">{m.dependencies}</td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-400 align-top">
                      {m.durationEstimate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'finalProjectBrief':
        return (
          <div className="space-y-5">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
              {a.finalProjectBrief}
            </div>
            {a.recommendedNextSteps.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Recommended Next Steps
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                  {a.recommendedNextSteps.map((s, i) => (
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

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {analysis.projectTitle}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>{project.input.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.input.language}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Readiness {analysis.readinessAssessment.score}/100 ({analysis.readinessAssessment.level})
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Before &amp; After</span>
          </button>
          <button
            type="button"
            onClick={copyAllResults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            {copiedId === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>Copy JSON</span>
          </button>
          <button
            type="button"
            onClick={onSaveProject}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Project</span>
          </button>
          <button
            type="button"
            onClick={onNavigateQuestions}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <MessageSquareMore className="h-3.5 w-3.5" />
            <span>Clarify ({analysis.clientQuestions.filter((q) => !q.answered).length})</span>
          </button>
          <button
            type="button"
            onClick={onNavigateReport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Edit &amp; Export Report</span>
          </button>
        </div>
      </div>

      {/* Two-Column Section Nav + Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <nav
          aria-label="Analysis sections"
          className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 lg:sticky lg:top-20 max-h-[75vh] overflow-y-auto"
        >
          {DEFAULT_SECTION_ORDER.map((key) => {
            const count = getSectionCount(key);
            const active = activeSection === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveSection(key)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{SECTION_LABELS[key] || key}</span>
                {count !== null && (
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <section className="lg:col-span-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {SECTION_LABELS[activeSection] || activeSection}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyCurrentSection}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {copiedId === activeSection ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>Copy</span>
              </button>
              <button
                type="button"
                disabled={isRegeneratingSection === activeSection}
                onClick={() => onRegenerateSection(activeSection)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {isRegeneratingSection === activeSection ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Regenerate Section</span>
              </button>
            </div>
          </div>

          {renderSection(activeSection, analysis)}
        </section>
      </div>

      {/* Before & After Comparison Modal */}
      {showCompareModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Before &amp; After: Original Request vs. Structured Brief
              </h3>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Before · Raw User Input ({project.input.description.length} chars)
                </p>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {project.input.description}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-4">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  After · Structured Final Project Brief
                </p>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                  {analysis.finalProjectBrief}
                </p>
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  Confirmed: {analysis.confirmedRequirements.length} · Missing:{' '}
                  {analysis.missingRequirements.length} · Ambiguous:{' '}
                  {analysis.ambiguousRequirements.length} · Open Questions:{' '}
                  {analysis.clientQuestions.filter((q) => !q.answered).length}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
