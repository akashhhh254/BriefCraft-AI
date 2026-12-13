import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GitBranch,
  Layers,
  MessageSquarePlus,
  ShieldAlert,
} from 'lucide-react';
import type {
  AnalysisData,
  DevelopmentMilestone,
  Priority,
  ProjectRecord,
  ScopeCreepItem,
} from '../types/briefready';

interface RiskAndDependencyViewProps {
  project: ProjectRecord | null;
  analyzedProjects: ProjectRecord[];
  onSelectProject: (id: string) => void;
  onUpdateAnalysis: (analysis: AnalysisData, saveImmediate?: boolean) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const DECISIONS: ScopeCreepItem['decision'][] = ['Needs Approval', 'In Scope', 'Out of Scope'];
const MILESTONE_STATUSES: NonNullable<DevelopmentMilestone['status']>[] = [
  'Planned',
  'In Progress',
  'Completed',
];

function PriorityText({ value }: { value: Priority | string }) {
  const cls =
    value === 'Critical'
      ? 'text-red-700 dark:text-red-400'
      : value === 'High'
      ? 'text-amber-700 dark:text-amber-400'
      : value === 'Low'
      ? 'text-slate-500 dark:text-slate-400'
      : 'text-indigo-700 dark:text-indigo-400';
  return <span className={`text-xs font-semibold whitespace-nowrap ${cls}`}>{value}</span>;
}

export function RiskAndDependencyView({
  project,
  analyzedProjects,
  onSelectProject,
  onUpdateAnalysis,
  onNotify,
}: RiskAndDependencyViewProps) {
  const [selectedModuleName, setSelectedModuleName] = useState<string | null>(null);

  const analysis = project?.analysis || null;

  // Layout nodes for Interactive SVG Dependency Map
  const moduleGraph = useMemo(() => {
    if (!analysis || analysis.coreModules.length === 0) return { nodes: [], edges: [] };
    const mods = analysis.coreModules;
    const cols = Math.min(3, Math.max(2, Math.ceil(Math.sqrt(mods.length))));
    const nodes = mods.map((m, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return {
        module: m,
        x: 110 + col * 240,
        y: 64 + row * 124,
      };
    });

    const nodeByName = new Map(nodes.map((n) => [n.module.name.toLowerCase(), n]));
    const edges: Array<{ from: (typeof nodes)[number]; to: (typeof nodes)[number] }> = [];
    for (const n of nodes) {
      for (const dep of n.module.dependencies || []) {
        const depLower = dep.toLowerCase();
        const match =
          nodeByName.get(depLower) ||
          nodes.find(
            (candidate) =>
              candidate.module.name !== n.module.name &&
              (candidate.module.name.toLowerCase().includes(depLower) ||
                depLower.includes(candidate.module.name.toLowerCase()))
          );
        if (match && match !== n) {
          edges.push({ from: match, to: n });
        }
      }
    }
    return { nodes, edges, cols, rows: Math.ceil(mods.length / cols) };
  }, [analysis]);

  if (!project || !analysis) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <ShieldAlert className="h-9 w-9 text-indigo-600 dark:text-indigo-400 mx-auto" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Project Risk, Scope Creep &amp; Dependency Analysis
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Select an analyzed project to inspect contradictions, scope creep flags, risks, milestone
          progress, and module dependencies.
        </p>
        {analyzedProjects.length > 0 && (
          <div className="max-w-sm mx-auto">
            <select
              onChange={(e) => e.target.value && onSelectProject(e.target.value)}
              defaultValue=""
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="" disabled>
                Choose an analyzed project...
              </option>
              {analyzedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.analysis?.projectTitle || p.input.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  }

  const activeModule =
    analysis.coreModules.find((m) => m.name === selectedModuleName) || analysis.coreModules[0];

  const completedMilestones = analysis.developmentMilestones.filter(
    (m) => m.status === 'Completed'
  ).length;
  const milestonePct = analysis.developmentMilestones.length
    ? Math.round((completedMilestones / analysis.developmentMilestones.length) * 100)
    : 0;

  const handleAddConflictQuestion = (qText: string) => {
    const exists = analysis.clientQuestions.some(
      (q) => q.question.toLowerCase() === qText.toLowerCase()
    );
    if (exists) {
      onNotify('info', 'This clarification question is already in Client Questions.');
      return;
    }
    const nextQuestions = [
      ...analysis.clientQuestions,
      {
        id: `cq-conflict-${Date.now()}`,
        question: qText,
        category: 'Business Requirements' as const,
        reason: 'Generated from Contradiction Detector',
        priority: 'Critical' as const,
        answered: false,
        answer: '',
        isCustom: true,
      },
    ];
    onUpdateAnalysis({ ...analysis, clientQuestions: nextQuestions }, true);
    onNotify('success', 'Added resolution question to Client Clarification Queue');
  };

  const svgHeight = Math.max(220, (moduleGraph.rows || 1) * 124 + 40);
  const svgWidth = Math.max(560, (moduleGraph.cols || 2) * 240 + 40);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Project Risk, Contradictions &amp; Dependency Map
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Deep audit for <strong className="text-slate-900 dark:text-white">{analysis.projectTitle}</strong>
          : conflicting statements, out-of-scope creep requests, technical risks, and module
          dependencies.
        </p>
      </div>

      {/* Top Grid: Contradiction Detector + Scope Creep Detector */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contradiction Detector */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              <span>Contradiction Detector</span>
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {analysis.contradictions.length} found
            </span>
          </div>

          {analysis.contradictions.length === 0 ? (
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 flex items-center gap-2.5 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>No conflicting requirements detected in the project description.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {analysis.contradictions.map((c) => {
                const suggestedQ = c.suggestedQuestion || c.resolutionNeeded;
                return (
                  <div
                    key={c.id}
                    className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/40 dark:bg-red-950/20 p-4 space-y-2 text-xs"
                  >
                    <p className="text-slate-800 dark:text-slate-200">
                      <strong>Statement A:</strong> {c.statementA}
                    </p>
                    <p className="text-slate-800 dark:text-slate-200">
                      <strong>Statement B:</strong> {c.statementB}
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">
                      <strong>Conflict:</strong> {c.conflictExplanation}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-900 dark:text-white">
                        Resolution: {c.resolutionNeeded}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddConflictQuestion(suggestedQ)}
                        className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-red-700 dark:text-red-300 hover:bg-red-50 cursor-pointer"
                      >
                        <MessageSquarePlus className="h-3 w-3" />
                        <span>Add to Client Questions</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Scope Creep Detector */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Scope Creep Detector</span>
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {analysis.scopeCreepItems?.length || 0} flagged
            </span>
          </div>

          {!analysis.scopeCreepItems || analysis.scopeCreepItems.length === 0 ? (
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs text-slate-600 dark:text-slate-400">
              No out-of-scope or secondary expansion items detected outside core Phase 1 goals.
            </div>
          ) : (
            <div className="space-y-3">
              {analysis.scopeCreepItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.request}
                    </p>
                    <PriorityText value={item.impact} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {item.reasonOutsideScope}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {DECISIONS.map((dec) => {
                      const active = item.decision === dec;
                      return (
                        <button
                          key={dec}
                          type="button"
                          onClick={() => {
                            const next = [...analysis.scopeCreepItems];
                            next[idx] = { ...item, decision: dec };
                            onUpdateAnalysis({ ...analysis, scopeCreepItems: next }, true);
                            onNotify('success', `Marked "${item.request}" as ${dec}`);
                          }}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {dec}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Interactive SVG Project Dependency Map */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Interactive Project Dependency Map</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any module node to inspect upstream dependencies and core features.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {analysis.coreModules.length} modules · {moduleGraph.edges.length} links
          </span>
        </div>

        {analysis.coreModules.length === 0 ? (
          <p className="text-xs text-slate-500">No core modules found for dependency mapping.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-auto min-w-[480px]"
                role="img"
                aria-label="Module dependency graph"
              >
                <defs>
                  <marker
                    id="dep-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" className="fill-indigo-500" />
                  </marker>
                </defs>

                {moduleGraph.edges.map((edge, idx) => {
                  const highlighted =
                    activeModule &&
                    (edge.from.module.name === activeModule.name ||
                      edge.to.module.name === activeModule.name);
                  return (
                    <line
                      key={idx}
                      x1={edge.from.x}
                      y1={edge.from.y + 26}
                      x2={edge.to.x}
                      y2={edge.to.y - 26}
                      strokeWidth={highlighted ? 2.2 : 1.3}
                      className={
                        highlighted
                          ? 'stroke-indigo-600 dark:stroke-indigo-400'
                          : 'stroke-slate-300 dark:stroke-slate-700'
                      }
                      markerEnd="url(#dep-arrow)"
                    />
                  );
                })}

                {moduleGraph.nodes.map((node) => {
                  const selected = activeModule?.name === node.module.name;
                  return (
                    <g
                      key={node.module.id}
                      onClick={() => setSelectedModuleName(node.module.name)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={node.x - 95}
                        y={node.y - 26}
                        width={190}
                        height={52}
                        rx={8}
                        className={
                          selected
                            ? 'fill-indigo-600 stroke-indigo-700'
                            : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
                        }
                        strokeWidth={selected ? 2 : 1.2}
                      />
                      <text
                        x={node.x}
                        y={node.y - 2}
                        textAnchor="middle"
                        className={`text-[11px] font-semibold ${
                          selected
                            ? 'fill-white'
                            : 'fill-slate-900 dark:fill-slate-100'
                        }`}
                      >
                        {node.module.name.slice(0, 24)}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 14}
                        textAnchor="middle"
                        className={`text-[9.5px] ${
                          selected ? 'fill-indigo-100' : 'fill-slate-500 dark:fill-slate-400'
                        }`}
                      >
                        {node.module.keyFeatures.length} features ·{' '}
                        {node.module.dependencies.length} deps
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activeModule && (
              <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                  Selected Module
                </p>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {activeModule.name}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {activeModule.purpose}
                </p>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                    Key Features
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {activeModule.keyFeatures.map((kf, i) => (
                      <li key={i}>{kf}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                    Dependencies
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {activeModule.dependencies.join(', ') || 'No upstream module dependencies'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bottom Grid: Risk Matrix + Milestone Progress Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Risk Assessment &amp; Mitigation Matrix
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Risk</th>
                  <th className="py-2 pr-3 font-semibold">Impact</th>
                  <th className="py-2 font-semibold">Mitigation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {analysis.risks.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white align-top">
                      {r.category}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300 align-top">
                      {r.risk}
                    </td>
                    <td className="py-2.5 pr-3 align-top">
                      <PriorityText value={r.impact} />
                    </td>
                    <td className="py-2.5 text-slate-600 dark:text-slate-400 align-top">
                      {r.mitigation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Milestone Progress Tracker
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
              {milestonePct}% ({completedMilestones}/{analysis.developmentMilestones.length})
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full transition-all"
              style={{ width: `${milestonePct}%` }}
            />
          </div>

          <div className="space-y-3">
            {analysis.developmentMilestones.map((m, idx) => (
              <div
                key={m.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {m.phase}
                  </p>
                  <select
                    aria-label={`Status for ${m.phase}`}
                    value={m.status || 'Planned'}
                    onChange={(e) => {
                      const next = [...analysis.developmentMilestones];
                      next[idx] = {
                        ...m,
                        status: e.target.value as NonNullable<DevelopmentMilestone['status']>,
                      };
                      onUpdateAnalysis({ ...analysis, developmentMilestones: next }, true);
                    }}
                    className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px]"
                  >
                    {MILESTONE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {m.durationEstimate} · {m.deliverables.join('; ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
