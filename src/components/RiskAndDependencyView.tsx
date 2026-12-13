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
      ? 'text-[#B42318] bg-[#FEF3F2] border-[#FECDCA]'
      : value === 'High'
      ? 'text-[#B54708] bg-[#FFFAEB] border-[#FEDF89]'
      : value === 'Low'
      ? 'text-[#475467] bg-[#F7F8FA] border-[#E4E7EC]'
      : 'text-[#2447A8] bg-[#EEF3FF] border-[#C7D7FE]';
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls}`}
    >
      {value}
    </span>
  );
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
      <div className="mx-auto max-w-3xl br-card p-8 text-center space-y-4">
        <ShieldAlert className="h-9 w-9 text-[#2447A8] mx-auto" />
        <h1 className="font-display text-xl font-bold text-[#172033]">
          Project Risk, Scope Creep &amp; Dependency Analysis
        </h1>
        <p className="text-sm text-[#475467]">
          Select an analyzed project to inspect contradictions, scope creep flags, risks, milestone
          progress, and module dependencies.
        </p>
        {analyzedProjects.length > 0 && (
          <div className="max-w-sm mx-auto">
            <select
              aria-label="Choose analyzed project"
              onChange={(e) => e.target.value && onSelectProject(e.target.value)}
              defaultValue=""
              className="br-input"
            >
              <option value="" disabled className="bg-white text-[#667085]">
                Choose an analyzed project...
              </option>
              {analyzedProjects.map((p) => (
                <option key={p.id} value={p.id} className="bg-white text-[#172033]">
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
      <div className="pb-4 border-b border-[#E4E7EC]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#172033]">
          Project Risk, Contradictions &amp; Dependency Map
        </h1>
        <p className="mt-1 text-sm text-[#475467]">
          Deep audit for <strong className="text-[#172033]">{analysis.projectTitle}</strong>:
          conflicting statements, out-of-scope creep requests, technical risks, and module
          dependencies.
        </p>
      </div>

      {/* Top Grid: Contradiction Detector + Scope Creep Detector */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contradiction Detector */}
        <section className="br-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#172033] flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-[#B42318]" />
              <span>Contradiction Detector</span>
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#667085]">
              {analysis.contradictions.length} found
            </span>
          </div>

          {analysis.contradictions.length === 0 ? (
            <div className="rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] p-4 flex items-center gap-2.5 text-xs font-medium text-[#067647]">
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
                    className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-4 space-y-2 text-xs"
                  >
                    <p className="text-[#172033]">
                      <strong>Statement A:</strong> {c.statementA}
                    </p>
                    <p className="text-[#172033]">
                      <strong>Statement B:</strong> {c.statementB}
                    </p>
                    <p className="text-[#475467]">
                      <strong className="text-[#172033]">Conflict:</strong> {c.conflictExplanation}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#172033]">
                        Resolution: {c.resolutionNeeded}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddConflictQuestion(suggestedQ)}
                        className="inline-flex items-center gap-1 rounded border border-[#FECDCA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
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
        <section className="br-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#172033] flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#B54708]" />
              <span>Scope Creep Detector</span>
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#667085]">
              {analysis.scopeCreepItems?.length || 0} flagged
            </span>
          </div>

          {!analysis.scopeCreepItems || analysis.scopeCreepItems.length === 0 ? (
            <div className="rounded-lg border border-[#E4E7EC] bg-[#F7F8FA] p-4 text-xs text-[#475467]">
              No out-of-scope or secondary expansion items detected outside core Phase 1 goals.
            </div>
          ) : (
            <div className="space-y-3">
              {analysis.scopeCreepItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#E4E7EC] bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#172033]">{item.request}</p>
                    <PriorityText value={item.impact} />
                  </div>
                  <p className="text-xs text-[#475467]">{item.reasonOutsideScope}</p>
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
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#2447A8] bg-[#2447A8] text-white'
                              : 'border-[#D0D5DD] bg-white text-[#475467] hover:bg-[#F7F8FA] hover:text-[#172033]'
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
      <section className="br-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#172033] flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#2447A8]" />
              <span>Interactive Project Dependency Map</span>
            </h2>
            <p className="text-xs text-[#475467] mt-0.5">
              Click any module node to inspect upstream dependencies and core features.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#667085]">
            {analysis.coreModules.length} modules · {moduleGraph.edges.length} links
          </span>
        </div>

        {analysis.coreModules.length === 0 ? (
          <p className="text-xs text-[#667085]">No core modules found for dependency mapping.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 overflow-x-auto rounded-lg border border-[#E4E7EC] bg-[#F7F8FA] p-3">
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
                    <path d="M 0 1 L 10 5 L 0 9 z" className="fill-[#2447A8]" />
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
                      className={highlighted ? 'stroke-[#2447A8]' : 'stroke-[#D0D5DD]'}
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
                            ? 'fill-[#2447A8] stroke-[#2447A8]'
                            : 'fill-white stroke-[#D0D5DD]'
                        }
                        strokeWidth={selected ? 2 : 1.2}
                      />
                      <text
                        x={node.x}
                        y={node.y - 2}
                        textAnchor="middle"
                        className={`text-[11px] font-semibold ${
                          selected ? 'fill-white' : 'fill-[#172033]'
                        }`}
                      >
                        {node.module.name.slice(0, 24)}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 14}
                        textAnchor="middle"
                        className={`text-[9.5px] ${
                          selected ? 'fill-[#DCE6FF]' : 'fill-[#475467]'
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
              <div className="lg:col-span-4 rounded-lg border border-[#E4E7EC] bg-white p-4 space-y-3">
                <p className="text-xs font-bold text-[#2447A8]">Selected Module</p>
                <h3 className="font-display text-base font-bold text-[#172033]">
                  {activeModule.name}
                </h3>
                <p className="text-xs leading-relaxed text-[#475467]">{activeModule.purpose}</p>
                <div>
                  <p className="text-[11px] font-semibold text-[#667085] uppercase tracking-wide mb-1">
                    Key Features
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#172033]">
                    {activeModule.keyFeatures.map((kf, i) => (
                      <li key={i}>{kf}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#667085] uppercase tracking-wide mb-1">
                    Dependencies
                  </p>
                  <p className="text-xs text-[#475467]">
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
        <section className="lg:col-span-7 br-card p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#172033]">
            Risk Assessment &amp; Mitigation Matrix
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4E7EC] text-[#667085]">
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Risk</th>
                  <th className="py-2 pr-3 font-semibold">Impact</th>
                  <th className="py-2 font-semibold">Mitigation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {analysis.risks.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#172033] align-top">
                      {r.category}
                    </td>
                    <td className="py-2.5 pr-3 text-[#172033] align-top">{r.risk}</td>
                    <td className="py-2.5 pr-3 align-top">
                      <PriorityText value={r.impact} />
                    </td>
                    <td className="py-2.5 text-[#475467] align-top">{r.mitigation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 br-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#172033]">
              Milestone Progress Tracker
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#2447A8]">
              {milestonePct}% ({completedMilestones}/{analysis.developmentMilestones.length})
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#F7F8FA] border border-[#E4E7EC] overflow-hidden">
            <div
              className="h-full bg-[#067647] rounded-full transition-all"
              style={{ width: `${milestonePct}%` }}
            />
          </div>

          <div className="space-y-3">
            {analysis.developmentMilestones.map((m, idx) => (
              <div
                key={m.id}
                className="rounded-lg border border-[#E4E7EC] bg-white p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#172033]">{m.phase}</p>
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
                    className="rounded border border-[#D0D5DD] bg-white px-2 py-1 text-[11px] font-medium text-[#172033] focus:border-[#2447A8] focus:outline-none"
                  >
                    {MILESTONE_STATUSES.map((st) => (
                      <option key={st} value={st} className="bg-white text-[#172033]">
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[11px] text-[#475467]">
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
