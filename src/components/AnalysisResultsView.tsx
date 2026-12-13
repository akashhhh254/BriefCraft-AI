import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Bot,
  Check,
  Copy,
  Download,
  Edit3,
  FileSearch,
  FileText,
  Loader2,
  MessageSquareMore,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { AnalysisData, Priority, ProjectRecord } from '../types/briefready';
import { DEFAULT_SECTION_ORDER, SECTION_LABELS } from '../types/briefready';

interface AnalysisResultsViewProps {
  project: ProjectRecord;
  isRegeneratingSection: string | null;
  onUpdateAnalysis: (analysis: AnalysisData, saveImmediate?: boolean) => void;
  onRegenerateSection: (sectionKey: string) => void;
  onSaveProject: () => void;
  onNavigateEvidenceExplorer: () => void;
  onNavigateQuestions: () => void;
  onNavigateReport: () => void;
  onNavigateAnalystChat: () => void;
  onNavigateRiskAnalysis: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const PRIORITIES: Priority[] = ['Critical', 'High', 'Medium', 'Low'];

const CORE_BRIEF_JUMP_SECTIONS: Array<{ key: string; label: string }> = [
  { key: 'projectOverview', label: 'Project Overview' },
  { key: 'confirmedRequirements', label: 'Confirmed Requirements' },
  { key: 'missingRequirements', label: 'Missing Requirements' },
  { key: 'assumptions', label: 'Assumptions' },
  { key: 'clientQuestions', label: 'Questions for Client' },
  { key: 'finalProjectBrief', label: 'Final Project Brief' },
];

function PriorityText({ value }: { value: Priority | string }) {
  const cls =
    value === 'Critical'
      ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-900'
      : value === 'High'
      ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-900'
      : value === 'Low'
      ? 'text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
      : 'text-[#2447A8] dark:text-blue-300 bg-[#EEF3FF] dark:bg-blue-950/60 border-[#C7D7FE] dark:border-blue-800';
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls}`}
    >
      {value}
    </span>
  );
}

export function AnalysisResultsView({
  project,
  isRegeneratingSection,
  onUpdateAnalysis,
  onRegenerateSection,
  onSaveProject,
  onNavigateEvidenceExplorer,
  onNavigateQuestions,
  onNavigateReport,
  onNavigateAnalystChat,
  onNavigateRiskAnalysis,
  onNotify,
}: AnalysisResultsViewProps) {
  const [activeSection, setActiveSection] = useState<string>('executiveSummary');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const analysis = project.analysis;

  const priorityCounts = useMemo(() => {
    const counts: Record<Priority, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    if (!analysis) return counts;
    for (const r of analysis.functionalRequirements) {
      if (counts[r.priority] !== undefined) counts[r.priority] += 1;
    }
    return counts;
  }, [analysis]);

  const matchingSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !analysis) return new Set(DEFAULT_SECTION_ORDER);
    const matched = new Set<string>();
    for (const key of DEFAULT_SECTION_ORDER) {
      const label = (SECTION_LABELS[key] || key).toLowerCase();
      const rawVal = (analysis as unknown as Record<string, unknown>)[key];
      const serialized =
        typeof rawVal === 'string' ? rawVal.toLowerCase() : JSON.stringify(rawVal ?? '').toLowerCase();
      if (label.includes(q) || serialized.includes(q)) {
        matched.add(key);
      }
    }
    return matched;
  }, [analysis, searchQuery]);

  if (!analysis) {
    return (
      <div className="mx-auto max-w-2xl br-card p-8 text-center">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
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

  const formatSectionMarkdown = (key: string): string => {
    const label = SECTION_LABELS[key] || key;
    const val = (analysis as unknown as Record<string, unknown>)[key];
    if (typeof val === 'string') {
      return `# ${analysis.projectTitle}\n## ${label}\n\n${val}\n`;
    }
    if (key === 'projectScope') {
      return [
        `# ${analysis.projectTitle}`,
        `## ${label}`,
        `### In Scope\n${analysis.projectScope.inScope.map((s) => `- ${s}`).join('\n') || '- None'}`,
        `### Out of Scope\n${analysis.projectScope.outOfScope.map((s) => `- ${s}`).join('\n') || '- None'}`,
        `### To Be Confirmed\n${analysis.projectScope.toBeConfirmed.map((s) => `- ${s}`).join('\n') || '- None'}`,
      ].join('\n\n');
    }
    if (Array.isArray(val)) {
      const rows = val.map((item) =>
        typeof item === 'object' && item !== null
          ? `- ${Object.entries(item)
              .filter(([k]) => k !== 'id')
              .map(([k, v]) => `**${k}:** ${Array.isArray(v) ? v.join(', ') : String(v ?? '')}`)
              .join(' · ')}`
          : `- ${String(item)}`
      );
      return `# ${analysis.projectTitle}\n## ${label}\n\n${rows.join('\n')}\n`;
    }
    return `# ${analysis.projectTitle}\n## ${label}\n\n${JSON.stringify(val, null, 2)}\n`;
  };

  const copyCurrentSection = () => {
    copyText(activeSection, formatSectionMarkdown(activeSection));
  };

  const exportCurrentSection = () => {
    const md = formatSectionMarkdown(activeSection);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id}-${activeSection}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    onNotify('success', `Exported ${SECTION_LABELS[activeSection] || activeSection} as Markdown`);
  };

  const copyAllResults = () => {
    copyText('all', JSON.stringify(analysis, null, 2));
  };

  const matchesSearch = (text: string) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return text.toLowerCase().includes(q);
  };

  const totalFr = Math.max(1, analysis.functionalRequirements.length);

  const renderSection = (key: string, a: AnalysisData) => {
    switch (key) {
      case 'executiveSummary':
        return (
          <div className="space-y-6">
            <p className="text-sm lg:text-base leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
              {a.executiveSummary}
            </p>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Transparent Specification Readiness Score
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {a.readinessAssessment.score}/100 · {a.readinessAssessment.level}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {a.readinessAssessment.explanation}
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {a.readinessAssessment.criteria.map((c) => (
                  <div
                    key={c.label}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-3"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <span>{c.label}</span>
                      <span className="font-mono tabular-nums">
                        {c.score}/{c.maxScore}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-50 dark:bg-slate-900/60 overflow-hidden border border-slate-200 dark:border-slate-800">
                      <div
                        className="h-full bg-[#2447A8] rounded-full"
                        style={{
                          width: `${Math.min(100, Math.round((c.score / Math.max(1, c.maxScore)) * 100))}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">{c.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'projectOverview':
        return (
          <div className="space-y-5">
            <p className="text-sm lg:text-base leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
              {a.projectOverview}
            </p>
            {a.problemStatement && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">Problem Statement</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{a.problemStatement}</p>
              </div>
            )}
          </div>
        );

      case 'confirmedRequirements': {
        const rows = a.confirmedRequirements.filter((r) =>
          matchesSearch(`${r.title} ${r.description} ${r.evidence} ${r.priority}`)
        );
        return rows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {a.confirmedRequirements.length === 0
              ? 'No explicit requirements were confirmed directly from the input.'
              : 'No confirmed requirements match your search filter.'}
          </p>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => {
              const isEditing = editingItemId === r.id;
              const realIdx = a.confirmedRequirements.findIndex((item) => item.id === r.id);
              return (
                <div
                  key={r.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    {isEditing ? (
                      <input
                        type="text"
                        value={r.title}
                        aria-label="Edit requirement title"
                        onChange={(e) => {
                          const next = [...a.confirmedRequirements];
                          next[realIdx] = { ...r, title: e.target.value };
                          onUpdateAnalysis({ ...a, confirmedRequirements: next });
                        }}
                        className="flex-1 min-w-[200px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2.5 py-1 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                      />
                    ) : (
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{r.title}</h3>
                    )}

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Priority for ${r.title}`}
                        value={r.priority}
                        onChange={(e) => {
                          const next = [...a.confirmedRequirements];
                          next[realIdx] = { ...r, priority: e.target.value as Priority };
                          onUpdateAnalysis({ ...a, confirmedRequirements: next }, true);
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p} className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                            {p}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`Status for ${r.title}`}
                        value={r.status || 'Confirmed'}
                        onChange={(e) => {
                          const next = [...a.confirmedRequirements];
                          next[realIdx] = {
                            ...r,
                            status: e.target.value as 'Confirmed' | 'In Review' | 'Deferred',
                          };
                          onUpdateAnalysis({ ...a, confirmedRequirements: next }, true);
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                      >
                        <option value="Confirmed" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                          Confirmed
                        </option>
                        <option value="In Review" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                          In Review
                        </option>
                        <option value="Deferred" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                          Deferred
                        </option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setEditingItemId(isEditing ? null : r.id)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
                        title={isEditing ? 'Done editing' : 'Edit requirement'}
                        aria-label={isEditing ? 'Done editing' : 'Edit requirement'}
                      >
                        {isEditing ? (
                          <Check className="h-3.5 w-3.5 text-[#067647]" />
                        ) : (
                          <Edit3 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <textarea
                      rows={2}
                      value={r.description}
                      aria-label="Edit requirement description"
                      onChange={(e) => {
                        const next = [...a.confirmedRequirements];
                        next[realIdx] = { ...r, description: e.target.value };
                        onUpdateAnalysis({ ...a, confirmedRequirements: next });
                      }}
                      className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                    />
                  ) : (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{r.description}</p>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Evidence:</span> {r.evidence}
                  </p>
                </div>
              );
            })}
          </div>
        );
      }

      case 'missingRequirements': {
        const rows = a.missingRequirements.filter((m) =>
          matchesSearch(`${m.detail} ${m.reason} ${m.importance}`)
        );
        return rows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No missing critical details detected.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((m) => (
              <div key={m.id} className="py-3.5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{m.detail}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{m.reason}</p>
                </div>
                <PriorityText value={m.importance} />
              </div>
            ))}
          </div>
        );
      }

      case 'ambiguousRequirements': {
        const rows = a.ambiguousRequirements.filter((item) =>
          matchesSearch(`${item.statement} ${item.ambiguity} ${item.clarificationNeeded}`)
        );
        return rows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No ambiguous statements flagged.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((item) => (
              <div key={item.id} className="py-3.5 space-y-1.5">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">“{item.statement}”</p>
                  <PriorityText value={item.priority} />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-slate-100">Ambiguity:</strong> {item.ambiguity}
                </p>
                <p className="text-xs text-[#2447A8] dark:text-blue-400">
                  <strong>Clarification needed:</strong> {item.clarificationNeeded}
                </p>
              </div>
            ))}
          </div>
        );
      }

      case 'assumptions':
        return a.assumptions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No assumptions recorded.</p>
        ) : (
          <div className="space-y-3">
            <p className="rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2 text-xs text-[#B54708] font-medium">
              Assumptions require client verification and are never treated as confirmed decisions.
            </p>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {a.assumptions
                .filter((item) =>
                  matchesSearch(`${item.assumption} ${item.rationale} ${item.riskIfWrong}`)
                )
                .map((item) => (
                  <div key={item.id} className="py-3 space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.assumption}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-slate-100">Rationale:</strong> {item.rationale}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <strong className="text-slate-600 dark:text-slate-300">Risk if incorrect:</strong>{' '}
                      {item.riskIfWrong}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        );

      case 'functionalRequirements': {
        const rows = a.functionalRequirements.filter((f) =>
          matchesSearch(`${f.code} ${f.title} ${f.description} ${f.priority}`)
        );
        return rows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No functional requirements match your search.</p>
        ) : (
          <div className="space-y-3">
            {rows.map((f) => {
              const isEditing = editingItemId === f.id;
              const realIdx = a.functionalRequirements.findIndex((item) => item.id === f.id);
              return (
                <div
                  key={f.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#2447A8] dark:text-blue-400">{f.code}</span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={f.title}
                          aria-label="Edit functional requirement title"
                          onChange={(e) => {
                            const next = [...a.functionalRequirements];
                            next[realIdx] = { ...f, title: e.target.value };
                            onUpdateAnalysis({ ...a, functionalRequirements: next });
                          }}
                          className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2 py-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                        />
                      ) : (
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{f.title}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Priority for ${f.code}`}
                        value={f.priority}
                        onChange={(e) => {
                          const next = [...a.functionalRequirements];
                          next[realIdx] = { ...f, priority: e.target.value as Priority };
                          onUpdateAnalysis({ ...a, functionalRequirements: next }, true);
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p} className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                            {p}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`Status for ${f.code}`}
                        value={f.status || 'Planned'}
                        onChange={(e) => {
                          const next = [...a.functionalRequirements];
                          next[realIdx] = {
                            ...f,
                            status: e.target.value as 'Planned' | 'Ready' | 'Needs Clarification',
                          };
                          onUpdateAnalysis({ ...a, functionalRequirements: next }, true);
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                      >
                        <option value="Planned" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                          Planned
                        </option>
                        <option value="Ready" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                          Ready
                        </option>
                        <option value="Needs Clarification" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                          Needs Clarification
                        </option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setEditingItemId(isEditing ? null : f.id)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
                        title={isEditing ? 'Done editing' : 'Edit requirement'}
                        aria-label={isEditing ? 'Done editing' : 'Edit requirement'}
                      >
                        {isEditing ? (
                          <Check className="h-3.5 w-3.5 text-[#067647]" />
                        ) : (
                          <Edit3 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <textarea
                      rows={2}
                      value={f.description}
                      aria-label="Edit functional requirement description"
                      onChange={(e) => {
                        const next = [...a.functionalRequirements];
                        next[realIdx] = { ...f, description: e.target.value };
                        onUpdateAnalysis({ ...a, functionalRequirements: next });
                      }}
                      className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2447A8] focus:outline-none"
                    />
                  ) : (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{f.description}</p>
                  )}

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Dependencies: {f.dependencies.join(', ') || 'None'}
                  </p>
                </div>
              );
            })}
          </div>
        );
      }

      case 'nonFunctionalRequirements':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Requirement</th>
                  <th className="py-2.5 pr-4 font-semibold">Target Metric</th>
                  <th className="py-2.5 font-semibold">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {a.nonFunctionalRequirements
                  .filter((n) => matchesSearch(`${n.category} ${n.requirement} ${n.targetMetric}`))
                  .map((n) => (
                    <tr key={n.id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 align-top">
                        {n.category}
                      </td>
                      <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">{n.requirement}</td>
                      <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400 align-top">
                        {n.targetMetric}
                      </td>
                      <td className="py-3 align-top">
                        <PriorityText value={n.priority} />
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
            <p className="rounded-lg border border-[#C7D7FE] dark:border-blue-800 bg-[#EEF3FF] dark:bg-blue-950/40 px-3 py-2 text-xs font-medium text-[#2447A8] dark:text-blue-400">
              Advisory Recommendations Only — confirm stack choices with client or engineering lead.
            </p>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {a.technicalRecommendations.map((t) => (
                <div key={t.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.layer}</span>
                    <span className="text-[11px] font-medium text-[#2447A8] dark:text-blue-400">
                      Recommended Option
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.recommendation}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{t.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'userRoles':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Role</th>
                  <th className="py-2.5 pr-4 font-semibold">Responsibilities</th>
                  <th className="py-2.5 font-semibold">Permissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {a.userRoles.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 align-top">{u.role}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">{u.responsibilities}</td>
                    <td className="py-3 text-slate-600 dark:text-slate-300 align-top">{u.permissions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'coreModules':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {a.coreModules.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-4 space-y-2"
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{m.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{m.purpose}</p>
                <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                  {m.keyFeatures.map((kf, i) => (
                    <li key={i}>{kf}</li>
                  ))}
                </ul>
                {m.dependencies.length > 0 && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Dependencies: {m.dependencies.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        );

      case 'databaseRequirements':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Entity</th>
                  <th className="py-2.5 pr-4 font-semibold">Attributes</th>
                  <th className="py-2.5 font-semibold">Relationships</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {a.databaseRequirements.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 align-top">{d.entity}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-300 align-top">
                      {d.attributes.join(', ')}
                    </td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-300 align-top">{d.relationships}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'apiRequirements':
        return !a.apiRequirements || a.apiRequirements.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No explicit API endpoints generated yet. Click Regenerate to derive REST/RPC endpoints
            for this architecture.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">Method</th>
                  <th className="py-2.5 pr-4 font-semibold">Endpoint</th>
                  <th className="py-2.5 pr-4 font-semibold">Purpose</th>
                  <th className="py-2.5 pr-4 font-semibold">Auth</th>
                  <th className="py-2.5 font-semibold">Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {a.apiRequirements.map((api) => (
                  <tr key={api.id}>
                    <td className="py-3 pr-3 font-mono text-xs font-bold text-[#2447A8] dark:text-blue-400 align-top">
                      {api.method}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-900 dark:text-slate-100 align-top">
                      {api.endpoint}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300 align-top">{api.purpose}</td>
                    <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400 align-top">
                      {api.authRequired}
                    </td>
                    <td className="py-3 text-xs font-mono text-slate-500 dark:text-slate-400 align-top">
                      {api.payloadSummary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'securityRequirements':
        return (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {a.securityRequirements.map((s) => (
              <div key={s.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{s.area}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{s.requirement}</p>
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
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Risk</th>
                  <th className="py-2.5 pr-4 font-semibold">Impact</th>
                  <th className="py-2.5 font-semibold">Mitigation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {a.risks.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 align-top">
                      {r.category}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">{r.risk}</td>
                    <td className="py-3 pr-4 align-top">
                      <PriorityText value={r.impact} />
                    </td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-300 align-top">{r.mitigation}</td>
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
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                {a.clientQuestions.filter((q) => q.answered).length} of {a.clientQuestions.length}{' '}
                questions answered.
              </p>
              <button
                type="button"
                onClick={onNavigateQuestions}
                className="br-btn-primary py-1.5 px-3.5 text-xs"
              >
                <MessageSquareMore className="h-3.5 w-3.5" />
                <span>Open Clarification Assistant</span>
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {a.clientQuestions.map((q) => (
                <div key={q.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {q.category} · {q.answered ? 'Answered' : 'Open'}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">{q.question}</p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{q.reason}</p>
                    {q.answer && (
                      <p className="mt-1.5 text-xs font-medium text-[#067647]">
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
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4">
              <h3 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">In Scope</h3>
              <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-slate-900 dark:text-slate-100">
                {a.projectScope.inScope.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-4">
              <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300">Out of Scope</h3>
              <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {a.projectScope.outOfScope.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4">
              <h3 className="text-xs font-bold text-amber-800 dark:text-amber-300">To Be Confirmed</h3>
              <ul className="mt-2.5 list-disc pl-4 space-y-1.5 text-xs text-slate-900 dark:text-slate-100">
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
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">Ref</th>
                  <th className="py-2.5 pr-4 font-semibold">Criterion</th>
                  <th className="py-2.5 font-semibold">Verification Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {a.acceptanceCriteria.map((ac) => (
                  <tr key={ac.id}>
                    <td className="py-3 pr-3 font-mono text-xs text-[#2447A8] dark:text-blue-400 font-semibold align-top">
                      {ac.reqRef}
                    </td>
                    <td className="py-3 pr-4 text-slate-900 dark:text-slate-100 align-top">{ac.criterion}</td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-300 align-top">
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
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Phase</th>
                  <th className="py-2.5 pr-4 font-semibold">Deliverables</th>
                  <th className="py-2.5 pr-4 font-semibold">Dependencies</th>
                  <th className="py-2.5 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {a.developmentMilestones.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 align-top">{m.phase}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top">
                      {m.deliverables.join('; ')}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400 align-top">{m.dependencies}</td>
                    <td className="py-3 text-xs font-medium text-[#172033] align-top">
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
            <div className="rounded-lg border border-[#E4E7EC] bg-[#F7F8FA] p-5 text-sm leading-relaxed text-[#172033] whitespace-pre-wrap">
              {a.finalProjectBrief}
            </div>
            {a.recommendedNextSteps.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#172033] mb-2">Recommended Next Steps</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#475467]">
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
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {analysis.projectTitle}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
            <span>{project.input.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.input.language}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
              Readiness {analysis.readinessAssessment.score}/100 ({analysis.readinessAssessment.level})
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNavigateEvidenceExplorer}
            className="br-btn-secondary py-2 px-3 text-xs"
          >
            <FileSearch className="h-3.5 w-3.5 text-[#2447A8] dark:text-blue-400" />
            <span>Explore Evidence</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="br-btn-secondary py-2 px-3 text-xs"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Before &amp; After</span>
          </button>
          <button
            type="button"
            onClick={copyAllResults}
            className="br-btn-secondary py-2 px-3 text-xs"
          >
            {copiedId === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>Copy JSON</span>
          </button>
          <button
            type="button"
            onClick={onSaveProject}
            className="br-btn-secondary py-2 px-3 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Snapshot</span>
          </button>
          <button
            type="button"
            onClick={onNavigateQuestions}
            className="br-btn-secondary py-2 px-3 text-xs"
          >
            <MessageSquareMore className="h-3.5 w-3.5" />
            <span>Clarify ({analysis.clientQuestions.filter((q) => !q.answered).length})</span>
          </button>
          <button
            type="button"
            onClick={onNavigateReport}
            className="br-btn-primary py-2 px-4 text-xs"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Document Studio</span>
          </button>
        </div>
      </div>

      {/* Core Brief Quick-Jump Bar */}
      <div className="br-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1.5">
            Core Brief
          </span>
          {CORE_BRIEF_JUMP_SECTIONS.map((item) => {
            const count = getSectionCount(item.key);
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveSection(item.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#2447A8] dark:border-[#3B66DF] bg-[#2447A8] dark:bg-[#3B66DF] text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 hover:border-[#2447A8] hover:bg-[#EEF3FF] dark:bg-blue-950/40 dark:hover:bg-blue-950/50'
                }`}
              >
                <span>{item.label}</span>
                {count !== null && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Three-Column Workspace: Section Nav | Main Analysis Content | Contextual Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Section Navigation + Search within analysis */}
        <aside className="lg:col-span-3 space-y-3 lg:sticky lg:top-20">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search within analysis..."
              aria-label="Search within analysis"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-8 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-[#2447A8] focus:outline-none focus:ring-2 focus:ring-[#2447A8]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <nav
            aria-label="Analysis sections"
            className="br-card p-2 max-h-[68vh] overflow-y-auto"
          >
            {DEFAULT_SECTION_ORDER.map((key) => {
              const isMatched = matchingSections.has(key);
              if (searchQuery.trim() && !isMatched) return null;
              const count = getSectionCount(key);
              const active = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveSection(key)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2447A8] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="truncate">{SECTION_LABELS[key] || key}</span>
                  {count !== null && (
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        active ? 'text-[#DCE6FF]' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Center Main Content */}
        <section className="lg:col-span-6 br-card p-5 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {SECTION_LABELS[activeSection] || activeSection}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyCurrentSection}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
              >
                {copiedId === activeSection ? (
                  <Check className="h-3.5 w-3.5 text-[#067647]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>Copy Section</span>
              </button>
              <button
                type="button"
                onClick={exportCurrentSection}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Section</span>
              </button>
              <button
                type="button"
                disabled={isRegeneratingSection === activeSection}
                onClick={() => onRegenerateSection(activeSection)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 cursor-pointer"
              >
                {isRegeneratingSection === activeSection ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Regenerate</span>
              </button>
            </div>
          </div>

          {renderSection(activeSection, analysis)}
        </section>

        {/* Right Contextual Insights Panel */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-20">
          {/* Readiness Card */}
          <div className="br-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Readiness Score</span>
              <span className="font-mono text-sm font-bold text-[#2447A8] dark:text-blue-400 tabular-nums">
                {analysis.readinessAssessment.score}/100
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-50 dark:bg-slate-900/60 overflow-hidden border border-slate-200 dark:border-slate-800">
              <div
                className="h-full bg-[#2447A8] rounded-full"
                style={{ width: `${analysis.readinessAssessment.score}%` }}
              />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {analysis.readinessAssessment.level}
            </p>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              {analysis.readinessAssessment.explanation}
            </p>
          </div>

          {/* Priority Distribution */}
          <div className="br-card p-4 space-y-3">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Requirement Priority Mix</p>
            <div className="space-y-2 text-xs">
              {PRIORITIES.map((p) => {
                const count = priorityCounts[p];
                const pct = Math.round((count / totalFr) * 100);
                return (
                  <div key={p} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <PriorityText value={p} />
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-50 dark:bg-slate-900/60 overflow-hidden border border-slate-200 dark:border-slate-800">
                      <div
                        className="h-full bg-[#2447A8] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contradictions & Scope Creep Signals */}
          <div className="br-card p-4 space-y-3">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Risk &amp; Scope Signals</p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-[#B42318]" />
                  Contradictions
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {analysis.contradictions.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">Scope Creep Flags</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {analysis.scopeCreepItems?.length || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">Identified Risks</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {analysis.risks.length}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateRiskAnalysis}
              className="br-btn-secondary w-full py-2 text-xs"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Inspect Risk &amp; Dependency Map</span>
            </button>
          </div>

          {/* Ask AI Analyst */}
          <div className="br-card p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">AI Business Analyst</p>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Ask context-aware questions about missing scope, architecture trade-offs, or rollout
              order.
            </p>
            <button
              type="button"
              onClick={onNavigateAnalystChat}
              className="br-btn-primary w-full py-2 text-xs"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Ask AI Analyst</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Before & After Comparison Modal */}
      {showCompareModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Before &amp; After: Original Request vs. Structured Brief
              </h3>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                aria-label="Close comparison dialog"
                className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Before · Raw User Input ({project.input.description.length} chars)
                </p>
                <p className="text-sm leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                  {project.input.description}
                </p>
              </div>
              <div className="rounded-lg border border-[#C7D7FE] dark:border-blue-800 bg-[#EEF3FF] dark:bg-blue-950/40 p-4 space-y-4">
                <p className="text-xs font-semibold text-[#2447A8] dark:text-blue-400">
                  After · Structured Final Project Brief
                </p>
                <p className="text-sm leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                  {analysis.finalProjectBrief}
                </p>
                <div className="pt-3 border-t border-[#C7D7FE] dark:border-blue-800 text-xs font-medium text-slate-900 dark:text-slate-100">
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
