import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileCheck2,
  HelpCircle,
  ListChecks,
  Loader2,
  Plus,
  Quote,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  BriefReviewDocument,
  BriefReviewResult,
  BriefReviewRiskPriority,
} from '../types/briefready';
import { runBriefReview } from '../services/apiService';

export const SAMPLE_CLIENT_REQUEST =
  'I need a modern e-commerce website for my clothing business. It should be fast and user-friendly. Complete it as soon as possible.';

type CategoryTab = 'confirmed' | 'unclear' | 'missing';

interface BriefReviewViewProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

function renderHighlightedText(sourceText: string, evidence: string, isVerified: boolean) {
  if (!evidence || !isVerified) {
    return <span className="text-slate-900 dark:text-slate-100">{sourceText}</span>;
  }
  const idx = sourceText.indexOf(evidence);
  if (idx === -1) {
    return <span className="text-slate-900 dark:text-slate-100">{sourceText}</span>;
  }
  const before = sourceText.slice(0, idx);
  const match = sourceText.slice(idx, idx + evidence.length);
  const after = sourceText.slice(idx + evidence.length);
  return (
    <>
      <span className="text-slate-600 dark:text-slate-300">{before}</span>
      <mark className="rounded bg-amber-100 dark:bg-amber-900/60 px-1 py-0.5 font-semibold text-slate-900 dark:text-amber-100 ring-1 ring-amber-500">
        {match}
      </mark>
      <span className="text-slate-600 dark:text-slate-300">{after}</span>
    </>
  );
}

function riskBadgeClasses(priority: BriefReviewRiskPriority): string {
  if (priority === 'High') {
    return 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900';
  }
  if (priority === 'Medium') {
    return 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900';
  }
  return 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
}

function confidenceBadgeClasses(confidence: 'High' | 'Medium' | 'Low'): string {
  if (confidence === 'High') {
    return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900';
  }
  if (confidence === 'Medium') {
    return 'bg-[#EEF3FF] dark:bg-blue-950/60 text-[#2447A8] dark:text-blue-300 border-[#C7D7FE] dark:border-blue-800';
  }
  return 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
}

export function BriefReviewView({ onNotify }: BriefReviewViewProps) {
  const [clientInput, setClientInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<BriefReviewResult | null>(null);

  const [activeTab, setActiveTab] = useState<CategoryTab>('confirmed');
  const [hoveredEvidence, setHoveredEvidence] = useState<{
    id: string;
    label: string;
    evidence: string;
    verified: boolean;
  } | null>(null);
  const [pinnedEvidence, setPinnedEvidence] = useState<{
    id: string;
    label: string;
    evidence: string;
    verified: boolean;
  } | null>(null);

  const [editableBrief, setEditableBrief] = useState<BriefReviewDocument | null>(null);
  const [newDeliverableText, setNewDeliverableText] = useState('');
  const [newClarifyText, setNewClarifyText] = useState('');
  const [newAwaitingText, setNewAwaitingText] = useState('');

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const sourceBoxRef = useRef<HTMLDivElement | null>(null);

  const activeEvidence = hoveredEvidence ?? pinnedEvidence;

  const copyToClipboard = async (text: string, tag: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(tag);
      onNotify('success', `${label} copied to clipboard`);
      setTimeout(() => setCopiedId((curr) => (curr === tag ? null : curr)), 2200);
    } catch {
      onNotify('error', 'Clipboard access is unavailable in this browser context.');
    }
  };

  const handleLoadSample = () => {
    setClientInput(SAMPLE_CLIENT_REQUEST);
    setErrorMsg(null);
  };

  const handleAnalyze = async () => {
    const trimmed = clientInput.trim();
    if (trimmed.length < 10) {
      setErrorMsg('Please paste a client request of at least 10 characters.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const review = await runBriefReview(trimmed);
      setResult(review);
      setEditableBrief(structuredClone(review.brief));
      setHoveredEvidence(null);
      setPinnedEvidence(null);
      if (review.confirmed.length > 0) {
        setActiveTab('confirmed');
      } else if (review.unclear.length > 0) {
        setActiveTab('unclear');
      } else {
        setActiveTab('missing');
      }
      onNotify('success', 'Client brief reviewed and evidence verified');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete brief review.';
      setErrorMsg(msg);
      onNotify('error', msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setClientInput('');
    setResult(null);
    setEditableBrief(null);
    setErrorMsg(null);
    setHoveredEvidence(null);
    setPinnedEvidence(null);
  };

  const formattedQuestionsText = useMemo(() => {
    if (!result || result.questions.length === 0) return '';
    return [
      `Client Clarification Questions (${result.projectTypeDetected})`,
      '',
      ...result.questions.map(
        (q, i) => `${i + 1}. [${q.riskPriority} Risk — ${q.gapRef}] ${q.question}`
      ),
    ].join('\n');
  }, [result]);

  const formattedBriefText = useMemo(() => {
    if (!editableBrief) return '';
    const deliverablesLines =
      editableBrief.confirmedDeliverables.length > 0
        ? editableBrief.confirmedDeliverables.map(
            (d) => `- [${d.checked ? 'x' : ' '}] ${d.text}`
          )
        : ['- None confirmed yet'];

    const clarifyLines =
      editableBrief.itemsToClarify.length > 0
        ? editableBrief.itemsToClarify.map((item) => `- ${item}`)
        : ['- None'];

    const awaitingLines =
      editableBrief.awaitingClientDetails.length > 0
        ? editableBrief.awaitingClientDetails.map((item) => `- ${item}`)
        : ['- None'];

    return [
      '# Project Brief Summary',
      '',
      '## Project Summary',
      editableBrief.projectSummary,
      '',
      '## Confirmed Deliverables',
      ...deliverablesLines,
      '',
      '## Items to Clarify',
      ...clarifyLines,
      '',
      '## Awaiting Client Details',
      ...awaitingLines,
    ].join('\n');
  }, [editableBrief]);

  const selectEvidenceForPin = (item: {
    id: string;
    label: string;
    evidence: string;
    verified: boolean;
  }) => {
    setPinnedEvidence(item);
    if (sourceBoxRef.current) {
      sourceBoxRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header Banner */}
      <section className="br-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-[#2447A8] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
                BriefReady
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Project Brief Review &amp; Requirement Clarification
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Turn Vague Client Requests into Verified Briefs
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Separate verbatim facts from subjective assumptions, uncover critical project gaps,
              and generate prioritized client questions with a ready-to-send brief.
            </p>
          </div>
          {result && (
            <button
              type="button"
              onClick={handleReset}
              className="br-btn-secondary text-xs self-start sm:self-center"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New Review</span>
            </button>
          )}
        </div>
      </section>

      {/* Step 1: Client Input */}
      <section className="br-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2447A8] text-xs font-semibold text-white tabular-nums">
              1
            </span>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Client Request Input
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#EEF3FF] dark:bg-blue-950/40 px-3 py-1.5 text-xs font-semibold text-[#2447A8] dark:text-blue-400 hover:bg-[#DCE6FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Load Sample Request</span>
            </button>
            {clientInput && !isAnalyzing && (
              <button
                type="button"
                onClick={() => setClientInput('')}
                className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="brief-review-input" className="br-label">
            Paste Client Request or Email
          </label>
          <textarea
            id="brief-review-input"
            rows={4}
            value={clientInput}
            onChange={(e) => {
              setClientInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Paste an email, chat message, or informal project request from a client..."
            className="br-input leading-relaxed"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-xs text-[#B42318]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#B42318]" />
              <span className="font-medium">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              className="font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer text-[#B42318]"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="h-4 w-4 text-[#2447A8] dark:text-blue-400 shrink-0" />
            <span>
              Privacy note: Client text is processed ephemerally via an AI provider and is not
              stored permanently.
            </span>
          </div>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={isAnalyzing || clientInput.trim().length < 10}
            className="br-btn-primary"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing &amp; Verifying Evidence...</span>
              </>
            ) : (
              <>
                <FileCheck2 className="h-4 w-4" />
                <span>Analyze Client Request</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Loading Skeleton */}
      {isAnalyzing && (
        <section
          aria-label="Analyzing request"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse"
        >
          <div className="lg:col-span-7 br-card p-6 space-y-4">
            <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-16 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800" />
              <div className="h-16 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800" />
              <div className="h-16 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800" />
            </div>
            <div className="h-24 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800" />
            <div className="h-24 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800" />
          </div>
          <div className="lg:col-span-5 br-card p-6 space-y-4">
            <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-32 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800" />
          </div>
        </section>
      )}

      {/* Analysis Output */}
      {!isAnalyzing && result && editableBrief && (
        <>
          {/* Classification Summary Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('confirmed')}
              className={`rounded-xl border p-4 text-left transition-colors cursor-pointer bg-white dark:bg-[#131b2b] ${
                activeTab === 'confirmed'
                  ? 'border-[#2447A8] ring-2 ring-[#2447A8]/15'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#067647]">
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmed
                </span>
                <span className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {result.confirmed.length}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                Verified verbatim in source text · High confidence
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('unclear')}
              className={`rounded-xl border p-4 text-left transition-colors cursor-pointer bg-white dark:bg-[#131b2b] ${
                activeTab === 'unclear'
                  ? 'border-[#2447A8] ring-2 ring-[#2447A8]/15'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B54708]">
                  <AlertTriangle className="h-4 w-4" />
                  Unclear
                </span>
                <span className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {result.unclear.length}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                Vague, subjective, or unverified claims
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('missing')}
              className={`rounded-xl border p-4 text-left transition-colors cursor-pointer bg-white dark:bg-[#131b2b] ${
                activeTab === 'missing'
                  ? 'border-[#2447A8] ring-2 ring-[#2447A8]/15'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B42318]">
                  <HelpCircle className="h-4 w-4" />
                  Missing
                </span>
                <span className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {result.missing.length}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                Essential details omitted · High priority
              </p>
            </button>
          </section>

          {/* 3-Category Classification & Verbatim Evidence Viewer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 br-card overflow-hidden">
              <div className="border-b border-slate-200 dark:border-slate-800 px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2447A8] text-xs font-semibold text-white tabular-nums">
                    2
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      Requirement Classification
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Detected type: {result.projectTypeDetected}
                      {result.validationStats.downgradedCount > 0 &&
                        ` · ${result.validationStats.downgradedCount} unverified quote downgraded to Unclear`}
                    </p>
                  </div>
                </div>

                {/* Segmented Tabs */}
                <div
                  role="tablist"
                  aria-label="Requirement classification tabs"
                  className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-0.5"
                >
                  {(
                    [
                      { id: 'confirmed', label: 'Confirmed', count: result.confirmed.length },
                      { id: 'unclear', label: 'Unclear', count: result.unclear.length },
                      { id: 'missing', label: 'Missing', count: result.missing.length },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        type="button"
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selected
                            ? 'bg-[#2447A8] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            selected ? 'text-[#DCE6FF]' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-5 space-y-3">
                {activeTab === 'confirmed' && (
                  <>
                    {result.confirmed.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-600 dark:text-slate-300">
                        No requirements had a verbatim matching statement in the original text.
                        Check the Unclear tab for unverified or subjective statements.
                      </div>
                    ) : (
                      result.confirmed.map((item) => {
                        const isSelected = activeEvidence?.id === item.id;
                        return (
                          <div
                            key={item.id}
                            role="button"
                            tabIndex={0}
                            onMouseEnter={() =>
                              setHoveredEvidence({
                                id: item.id,
                                label: item.requirement,
                                evidence: item.evidence,
                                verified: true,
                              })
                            }
                            onMouseLeave={() => setHoveredEvidence(null)}
                            onClick={() =>
                              selectEvidenceForPin({
                                id: item.id,
                                label: item.requirement,
                                evidence: item.evidence,
                                verified: true,
                              })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                selectEvidenceForPin({
                                  id: item.id,
                                  label: item.requirement,
                                  evidence: item.evidence,
                                  verified: true,
                                });
                              }
                            }}
                            className={`rounded-lg border p-3.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#2447A8] bg-[#EEF3FF] dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] hover:border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 rounded border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-semibold text-[#067647]">
                                <CheckCircle2 className="h-3 w-3" />
                                Confirmed
                              </span>
                              <span
                                className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${confidenceBadgeClasses(
                                  item.confidence
                                )}`}
                              >
                                {item.confidence} Confidence
                              </span>
                            </div>
                            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.requirement}
                            </p>
                            <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 rounded px-2.5 py-1.5 border border-slate-200 dark:border-slate-800">
                              <Quote className="h-3.5 w-3.5 text-[#2447A8] dark:text-blue-400 shrink-0 mt-0.5" />
                              <span className="italic">“{item.evidence}”</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                )}

                {activeTab === 'unclear' && (
                  <>
                    {result.unclear.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-600 dark:text-slate-300">
                        No vague or ambiguous statements detected.
                      </div>
                    ) : (
                      result.unclear.map((item) => {
                        const isSelected = activeEvidence?.id === item.id;
                        return (
                          <div
                            key={item.id}
                            role="button"
                            tabIndex={0}
                            onMouseEnter={() =>
                              setHoveredEvidence({
                                id: item.id,
                                label: item.statement,
                                evidence: item.evidence,
                                verified: item.evidenceVerified,
                              })
                            }
                            onMouseLeave={() => setHoveredEvidence(null)}
                            onClick={() =>
                              selectEvidenceForPin({
                                id: item.id,
                                label: item.statement,
                                evidence: item.evidence,
                                verified: item.evidenceVerified,
                              })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                selectEvidenceForPin({
                                  id: item.id,
                                  label: item.statement,
                                  evidence: item.evidence,
                                  verified: item.evidenceVerified,
                                });
                              }
                            }}
                            className={`rounded-lg border p-3.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#2447A8] bg-[#EEF3FF] dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] hover:border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 rounded border border-[#FEDF89] bg-[#FFFAEB] px-2 py-0.5 text-[11px] font-semibold text-[#B54708]">
                                <AlertTriangle className="h-3 w-3" />
                                Unclear
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${confidenceBadgeClasses(
                                    item.confidence
                                  )}`}
                                >
                                  {item.confidence} Confidence
                                </span>
                                <span
                                  className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${riskBadgeClasses(
                                    item.riskPriority
                                  )}`}
                                >
                                  {item.riskPriority} Risk
                                </span>
                              </div>
                            </div>
                            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.statement}
                            </p>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.issue}</p>
                            {item.verificationNote && (
                              <p className="mt-1.5 text-[11px] font-semibold text-[#B54708]">
                                {item.verificationNote}
                              </p>
                            )}
                            {item.evidence && (
                              <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 rounded px-2.5 py-1.5 border border-slate-200 dark:border-slate-800">
                                <Quote className="h-3.5 w-3.5 text-[#B54708] shrink-0 mt-0.5" />
                                <span className="italic">“{item.evidence}”</span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </>
                )}

                {activeTab === 'missing' && (
                  <>
                    {result.missing.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-600 dark:text-slate-300">
                        No critical missing project details identified.
                      </div>
                    ) : (
                      result.missing.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded border border-[#FECDCA] bg-[#FEF3F2] px-2 py-0.5 text-[11px] font-semibold text-[#B42318]">
                              <HelpCircle className="h-3 w-3" />
                              Missing
                            </span>
                            <span
                              className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${riskBadgeClasses(
                                item.priority
                              )}`}
                            >
                              {item.priority} Priority
                            </span>
                          </div>
                          <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">{item.gap}</p>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.reason}</p>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            </section>

            {/* Right: Interactive Source Evidence Panel */}
            <aside
              ref={sourceBoxRef}
              className="lg:col-span-5 br-card p-5 space-y-3 lg:sticky lg:top-20"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Source Evidence Inspector
                </h3>
                {pinnedEvidence && (
                  <button
                    type="button"
                    onClick={() => setPinnedEvidence(null)}
                    className="text-xs font-semibold text-[#2447A8] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Clear selection
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Hover or click any Confirmed or Unclear requirement to highlight its exact matching
                phrase in the original request.
              </p>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                {activeEvidence
                  ? renderHighlightedText(
                      result.clientText,
                      activeEvidence.evidence,
                      activeEvidence.verified
                    )
                  : result.clientText}
              </div>

              {activeEvidence ? (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] px-3 py-2.5 text-xs space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Inspecting: {activeEvidence.label}
                  </p>
                  {activeEvidence.verified ? (
                    <p className="text-[#067647] font-medium">
                      Exact verbatim match verified in client request.
                    </p>
                  ) : (
                    <p className="text-[#B54708] font-medium">
                      No exact verbatim substring matched in the client request.
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Tip: Select a requirement card on the left to inspect its source evidence.
                </div>
              )}
            </aside>
          </div>

          {/* Step 3: Smart Client Questions */}
          <section className="br-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2447A8] text-xs font-semibold text-white tabular-nums">
                  3
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Smart Client Clarification Questions
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    One focused question per gap, ranked with High-risk items first.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  copyToClipboard(formattedQuestionsText, 'all-questions', 'Client questions')
                }
                disabled={result.questions.length === 0}
                className="br-btn-primary text-xs self-start sm:self-center"
              >
                {copiedId === 'all-questions' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied Questions</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    <span>Copy Questions for Client</span>
                  </>
                )}
              </button>
            </div>

            {result.questions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No clarification questions generated.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b]">
                {result.questions.map((q, index) => (
                  <div
                    key={q.id}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                          Q{String(index + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${riskBadgeClasses(
                            q.riskPriority
                          )}`}
                        >
                          {q.riskPriority} Risk
                        </span>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{q.gapRef}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{q.question}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{q.whyNeeded}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(q.question, q.id, 'Question')}
                      aria-label={`Copy question ${index + 1}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:bg-slate-900/60 whitespace-nowrap shrink-0 cursor-pointer self-start"
                    >
                      {copiedId === q.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#067647]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <ClipboardCopy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Step 4: Final Editable Brief & Interactive Deliverables Checklist */}
          <section className="br-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2447A8] text-xs font-semibold text-white tabular-nums">
                  4
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Final Editable Brief &amp; Deliverables Checklist
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Refine any section directly below before copying the brief for your team or
                    client.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => copyToClipboard(formattedBriefText, 'final-brief', 'Project brief')}
                className="br-btn-primary text-xs self-start sm:self-center"
              >
                {copiedId === 'final-brief' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Brief Copied</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    <span>Copy Brief</span>
                  </>
                )}
              </button>
            </div>

            {/* Project Summary */}
            <div className="space-y-1.5">
              <label htmlFor="editable-project-summary" className="br-label">
                Project Summary
              </label>
              <textarea
                id="editable-project-summary"
                rows={3}
                value={editableBrief.projectSummary}
                onChange={(e) =>
                  setEditableBrief((prev) =>
                    prev ? { ...prev, projectSummary: e.target.value } : prev
                  )
                }
                className="br-input"
              />
            </div>

            {/* Confirmed Deliverables Checklist */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <ListChecks className="h-3.5 w-3.5 text-[#2447A8] dark:text-blue-400" />
                  Confirmed Deliverables (
                  <span className="font-mono tabular-nums">
                    {editableBrief.confirmedDeliverables.filter((d) => d.checked).length}/
                    {editableBrief.confirmedDeliverables.length}
                  </span>
                  )
                </span>
              </div>

              <div className="space-y-2">
                {editableBrief.confirmedDeliverables.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-2"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      aria-label={`Mark deliverable "${item.text}" completed`}
                      onChange={(e) =>
                        setEditableBrief((prev) =>
                          prev
                            ? {
                                ...prev,
                                confirmedDeliverables: prev.confirmedDeliverables.map((d) =>
                                  d.id === item.id ? { ...d, checked: e.target.checked } : d
                                ),
                              }
                            : prev
                        )
                      }
                      className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 accent-[#2447A8] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={item.text}
                      aria-label="Edit deliverable"
                      onChange={(e) =>
                        setEditableBrief((prev) =>
                          prev
                            ? {
                                ...prev,
                                confirmedDeliverables: prev.confirmedDeliverables.map((d) =>
                                  d.id === item.id ? { ...d, text: e.target.value } : d
                                ),
                              }
                            : prev
                        )
                      }
                      className={`flex-1 min-w-0 bg-transparent text-sm focus:outline-none ${
                        item.checked
                          ? 'line-through text-slate-500 dark:text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    />
                    <button
                      type="button"
                      aria-label="Remove deliverable"
                      onClick={() =>
                        setEditableBrief((prev) =>
                          prev
                            ? {
                                ...prev,
                                confirmedDeliverables: prev.confirmedDeliverables.filter(
                                  (d) => d.id !== item.id
                                ),
                              }
                            : prev
                        )
                      }
                      className="p-1 text-slate-500 dark:text-slate-400 hover:text-[#B42318] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Add a deliverable item"
                    value={newDeliverableText}
                    onChange={(e) => setNewDeliverableText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newDeliverableText.trim()) {
                        e.preventDefault();
                        const txt = newDeliverableText.trim();
                        setEditableBrief((prev) =>
                          prev
                            ? {
                                ...prev,
                                confirmedDeliverables: [
                                  ...prev.confirmedDeliverables,
                                  { id: `deliv-${Date.now()}`, text: txt, checked: false },
                                ],
                              }
                            : prev
                        );
                        setNewDeliverableText('');
                      }
                    }}
                    placeholder="Add a deliverable item..."
                    className="br-input py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const txt = newDeliverableText.trim();
                      if (!txt) return;
                      setEditableBrief((prev) =>
                        prev
                          ? {
                              ...prev,
                              confirmedDeliverables: [
                                ...prev.confirmedDeliverables,
                                { id: `deliv-${Date.now()}`, text: txt, checked: false },
                              ],
                            }
                          : prev
                      );
                      setNewDeliverableText('');
                    }}
                    className="br-btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Items to Clarify & Awaiting Client Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Items to Clarify */}
              <div className="space-y-2.5">
                <label htmlFor="add-item-to-clarify" className="br-label">
                  Items to Clarify
                </label>
                <div className="space-y-2">
                  {editableBrief.itemsToClarify.map((item, idx) => (
                    <div
                      key={`clarify-${idx}`}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5"
                    >
                      <input
                        type="text"
                        value={item}
                        aria-label={`Item to clarify ${idx + 1}`}
                        onChange={(e) =>
                          setEditableBrief((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  itemsToClarify: prev.itemsToClarify.map((v, i) =>
                                    i === idx ? e.target.value : v
                                  ),
                                }
                              : prev
                          )
                        }
                        className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Remove item to clarify"
                        onClick={() =>
                          setEditableBrief((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  itemsToClarify: prev.itemsToClarify.filter((_, i) => i !== idx),
                                }
                              : prev
                          )
                        }
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-[#B42318] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <input
                      id="add-item-to-clarify"
                      type="text"
                      value={newClarifyText}
                      onChange={(e) => setNewClarifyText(e.target.value)}
                      placeholder="Add item to clarify..."
                      className="br-input py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const txt = newClarifyText.trim();
                        if (!txt) return;
                        setEditableBrief((prev) =>
                          prev
                            ? { ...prev, itemsToClarify: [...prev.itemsToClarify, txt] }
                            : prev
                        );
                        setNewClarifyText('');
                      }}
                      className="br-btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Awaiting Client Details */}
              <div className="space-y-2.5">
                <label htmlFor="add-awaiting-detail" className="br-label">
                  Awaiting Client Details
                </label>
                <div className="space-y-2">
                  {editableBrief.awaitingClientDetails.map((item, idx) => (
                    <div
                      key={`awaiting-${idx}`}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5"
                    >
                      <input
                        type="text"
                        value={item}
                        aria-label={`Awaiting client detail ${idx + 1}`}
                        onChange={(e) =>
                          setEditableBrief((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  awaitingClientDetails: prev.awaitingClientDetails.map((v, i) =>
                                    i === idx ? e.target.value : v
                                  ),
                                }
                              : prev
                          )
                        }
                        className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Remove awaiting detail"
                        onClick={() =>
                          setEditableBrief((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  awaitingClientDetails: prev.awaitingClientDetails.filter(
                                    (_, i) => i !== idx
                                  ),
                                }
                              : prev
                          )
                        }
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-[#B42318] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <input
                      id="add-awaiting-detail"
                      type="text"
                      value={newAwaitingText}
                      onChange={(e) => setNewAwaitingText(e.target.value)}
                      placeholder="Add awaiting client detail..."
                      className="br-input py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const txt = newAwaitingText.trim();
                        if (!txt) return;
                        setEditableBrief((prev) =>
                          prev
                            ? {
                                ...prev,
                                awaitingClientDetails: [...prev.awaitingClientDetails, txt],
                              }
                            : prev
                        );
                        setNewAwaitingText('');
                      }}
                      className="br-btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
