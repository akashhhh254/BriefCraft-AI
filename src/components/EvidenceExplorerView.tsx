import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileSearch,
  HelpCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type {
  AnalysisData,
  EvidenceClassification,
  ProjectRecord,
} from '../types/briefready';

interface EvidenceExplorerViewProps {
  project: ProjectRecord;
  onUpdateAnalysis: (next: AnalysisData, saveImmediate?: boolean) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type FilterTab = 'all' | 'Confirmed' | 'Unclear' | 'Missing';

interface UnifiedEvidenceRow {
  id: string;
  classification: EvidenceClassification;
  originalClassification: EvidenceClassification;
  title: string;
  detail: string;
  evidence: string;
  evidenceVerified: boolean;
  downgraded?: boolean;
  rationale: string;
}

export function EvidenceExplorerView({
  project,
  onUpdateAnalysis,
  onNotify,
}: EvidenceExplorerViewProps) {
  const analysis = project.analysis;
  const rawRequest = project.input.description || '';
  const [tab, setTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeEvidence, setActiveEvidence] = useState<string>('');
  const highlightRef = useRef<HTMLSpanElement | null>(null);

  const rows = useMemo<UnifiedEvidenceRow[]>(() => {
    if (!analysis) return [];
    const list: UnifiedEvidenceRow[] = [];

    analysis.confirmedRequirements.forEach((item) => {
      const effective = item.manualOverride || 'Confirmed';
      const verified = Boolean(item.evidence && rawRequest.includes(item.evidence));
      list.push({
        id: item.id,
        classification: effective,
        originalClassification: item.originalClassification || 'Confirmed',
        title: item.title,
        detail: item.description,
        evidence: item.evidence,
        evidenceVerified: verified || Boolean(item.evidenceVerified),
        rationale: verified
          ? 'Verbatim sentence matched inside original client request.'
          : 'Explicit requirement extracted from project brief.',
      });
    });

    analysis.ambiguousRequirements.forEach((item) => {
      const effective = item.manualOverride || 'Unclear';
      const ev = item.evidence || '';
      const verified = Boolean(ev && rawRequest.includes(ev));
      list.push({
        id: item.id,
        classification: effective,
        originalClassification: item.originalClassification || 'Unclear',
        title: item.statement,
        detail: item.clarificationNeeded || item.ambiguity,
        evidence: ev,
        evidenceVerified: verified,
        downgraded: item.downgradedFromConfirmed,
        rationale: item.verificationNote || item.ambiguity,
      });
    });

    analysis.missingRequirements.forEach((item) => {
      const effective = item.manualOverride || 'Missing';
      list.push({
        id: item.id,
        classification: effective,
        originalClassification: item.originalClassification || 'Missing',
        title: item.detail,
        detail: item.reason,
        evidence: '',
        evidenceVerified: false,
        rationale: item.notMentionedLabel || 'Not mentioned in the original request.',
      });
    });

    return list;
  }, [analysis, rawRequest]);

  if (!analysis) return null;

  const filtered = rows.filter((r) => {
    if (tab !== 'all' && r.classification !== tab) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        r.evidence.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const counts = {
    all: rows.length,
    Confirmed: rows.filter((r) => r.classification === 'Confirmed').length,
    Unclear: rows.filter((r) => r.classification === 'Unclear').length,
    Missing: rows.filter((r) => r.classification === 'Missing').length,
  };

  const handleJumpToEvidence = (evidence: string) => {
    if (!evidence || !rawRequest.includes(evidence)) {
      onNotify('info', 'Exact verbatim sentence not present in original request.');
      return;
    }
    setActiveEvidence(evidence);
    setTimeout(() => {
      highlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  const handleReclassify = (row: UnifiedEvidenceRow, target: EvidenceClassification) => {
    const nextConfirmed = analysis.confirmedRequirements.map((c) =>
      c.id === row.id
        ? {
            ...c,
            originalClassification: c.originalClassification || ('Confirmed' as const),
            manualOverride: target,
          }
        : c
    );
    const nextAmbiguous = analysis.ambiguousRequirements.map((a) =>
      a.id === row.id
        ? {
            ...a,
            originalClassification: a.originalClassification || ('Unclear' as const),
            manualOverride: target,
          }
        : a
    );
    const nextMissing = analysis.missingRequirements.map((m) =>
      m.id === row.id
        ? {
            ...m,
            originalClassification: m.originalClassification || ('Missing' as const),
            manualOverride: target,
          }
        : m
    );

    onUpdateAnalysis(
      {
        ...analysis,
        confirmedRequirements: nextConfirmed,
        ambiguousRequirements: nextAmbiguous,
        missingRequirements: nextMissing,
      },
      true
    );
    onNotify(
      'success',
      `Reclassified as ${target} (original AI classification "${row.originalClassification}" preserved)`
    );
  };

  const renderHighlightedRequest = () => {
    if (!activeEvidence || !rawRequest.includes(activeEvidence)) {
      return (
        <p className="text-sm text-slate-700 dark:text-slate-200 leading-7 whitespace-pre-wrap">
          {rawRequest || 'No raw client request text available.'}
        </p>
      );
    }

    const idx = rawRequest.indexOf(activeEvidence);
    const before = rawRequest.slice(0, idx);
    const match = rawRequest.slice(idx, idx + activeEvidence.length);
    const after = rawRequest.slice(idx + activeEvidence.length);

    return (
      <p className="text-sm text-slate-700 dark:text-slate-200 leading-7 whitespace-pre-wrap">
        {before}
        <span
          ref={highlightRef}
          className="rounded px-1 py-0.5 bg-amber-200 dark:bg-amber-500/30 text-slate-900 dark:text-amber-100 font-semibold ring-2 ring-amber-400/70"
        >
          {match}
        </span>
        {after}
      </p>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Evidence Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Trace every extracted requirement back to verbatim evidence in the raw client request.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="tabular-nums font-medium">
            {counts.Confirmed} Confirmed · {counts.Unclear} Unclear · {counts.Missing} Missing
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Raw Client Request */}
        <div className="lg:col-span-5 br-card p-5 lg:sticky lg:top-24 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <FileSearch className="h-4 w-4 text-[#2447A8] dark:text-blue-400" />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Original Client Request
              </h2>
            </div>
            {activeEvidence && (
              <button
                type="button"
                onClick={() => setActiveEvidence('')}
                className="text-xs font-medium text-[#2447A8] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Clear Highlight
              </button>
            )}
          </div>

          <div className="max-h-[520px] overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
            {renderHighlightedRequest()}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Click <strong>Jump to Source</strong> on any requirement card to highlight its exact verbatim match inside the original text.
          </div>
        </div>

        {/* Right Pane: Classified Requirement Cards */}
        <div className="lg:col-span-7 space-y-4">
          <div className="br-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'Confirmed', 'Unclear', 'Missing'] as FilterTab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    tab === t
                      ? 'bg-[#2447A8] dark:bg-[#3B66DF] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {t === 'all' ? 'All' : t} ({counts[t]})
                </button>
              ))}
            </div>

            <div className="relative sm:w-56">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter evidence..."
                className="br-input pl-8 py-1.5 text-xs"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="br-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No items match the current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((row) => {
                const isConfirmed = row.classification === 'Confirmed';
                const isUnclear = row.classification === 'Unclear';
                return (
                  <div
                    key={`${row.originalClassification}-${row.id}`}
                    className="br-card p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {isConfirmed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : isUnclear ? (
                          <HelpCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {row.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {row.detail}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                          isConfirmed
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : isUnclear
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                            : 'bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800'
                        }`}
                      >
                        {row.classification}
                      </span>
                    </div>

                    {row.evidence ? (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Quoted Evidence{' '}
                            {row.evidenceVerified
                              ? '· Verbatim Verified'
                              : '· Unverified Quote'}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-800 dark:text-slate-200 break-words">
                            &ldquo;{row.evidence}&rdquo;
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {row.evidenceVerified && (
                            <button
                              type="button"
                              onClick={() => handleJumpToEvidence(row.evidence)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <span>Jump to Source</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(row.evidence);
                              onNotify('info', 'Copied verbatim quote');
                            }}
                            aria-label="Copy evidence quote"
                            className="inline-flex items-center justify-center rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-red-200/80 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/30 px-3 py-2 text-xs text-red-800 dark:text-red-300">
                        Not mentioned in the original request.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        {row.rationale}
                        {row.classification !== row.originalClassification && (
                          <span className="ml-1.5 font-medium text-slate-700 dark:text-slate-200">
                            (AI original: {row.originalClassification})
                          </span>
                        )}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Override:
                        </span>
                        {(['Confirmed', 'Unclear', 'Missing'] as EvidenceClassification[]).map(
                          (target) => (
                            <button
                              key={target}
                              type="button"
                              disabled={row.classification === target}
                              onClick={() => handleReclassify(row, target)}
                              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                row.classification === target
                                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white cursor-default'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {target}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
