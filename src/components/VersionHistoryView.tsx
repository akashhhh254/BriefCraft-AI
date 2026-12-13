import { useState } from 'react';
import { GitCompare, RotateCcw } from 'lucide-react';
import type { ProjectRecord, ProjectVersion } from '../types/briefready';

interface VersionHistoryViewProps {
  project: ProjectRecord | null;
  analyzedProjects: ProjectRecord[];
  onSelectProject: (id: string) => void;
  onRestoreVersion: (version: ProjectVersion) => void;
}

export function VersionHistoryView({
  project,
  analyzedProjects,
  onSelectProject,
  onRestoreVersion,
}: VersionHistoryViewProps) {
  const versions = project?.versions || [];
  const [baseIdx, setBaseIdx] = useState<number>(Math.max(0, versions.length - 2));
  const [targetIdx, setTargetIdx] = useState<number>(Math.max(0, versions.length - 1));

  if (!project || versions.length === 0) {
    return (
      <div className="mx-auto max-w-4xl br-card p-8 text-center space-y-4">
        <GitCompare className="h-8 w-8 text-slate-500 dark:text-slate-400 mx-auto" />
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {project
            ? 'No version snapshots yet for this project'
            : 'Select a project to compare versions'}
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Versions are recorded automatically on initial analysis, client re-analysis, and manual
          saves.
        </p>
        {!project && analyzedProjects.length > 0 && (
          <div className="max-w-sm mx-auto">
            <select
              aria-label="Choose a project to compare versions"
              onChange={(e) => e.target.value && onSelectProject(e.target.value)}
              defaultValue=""
              className="br-input"
            >
              <option value="" disabled className="bg-white dark:bg-[#131b2b] text-slate-500 dark:text-slate-400">
                Choose a project...
              </option>
              {analyzedProjects.map((p) => (
                <option key={p.id} value={p.id} className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                  {p.analysis?.projectTitle || p.input.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  }

  const base = versions[Math.min(baseIdx, versions.length - 1)];
  const target = versions[Math.min(targetIdx, versions.length - 1)];

  const baseConfirmedMap = new Map(base.analysis.confirmedRequirements.map((r) => [r.title, r]));
  const targetConfirmedMap = new Map(target.analysis.confirmedRequirements.map((r) => [r.title, r]));

  const addedConfirmed = target.analysis.confirmedRequirements.filter(
    (r) => !baseConfirmedMap.has(r.title)
  );
  const removedConfirmed = base.analysis.confirmedRequirements.filter(
    (r) => !targetConfirmedMap.has(r.title)
  );
  const modifiedConfirmed = target.analysis.confirmedRequirements.filter((r) => {
    const prev = baseConfirmedMap.get(r.title);
    return prev && (prev.description !== r.description || prev.priority !== r.priority);
  });

  const baseInScope = new Set(base.analysis.projectScope.inScope);
  const targetInScope = new Set(target.analysis.projectScope.inScope);
  const addedScope = target.analysis.projectScope.inScope.filter((s) => !baseInScope.has(s));
  const removedScope = base.analysis.projectScope.inScope.filter((s) => !targetInScope.has(s));

  const baseRisks = new Set(base.analysis.risks.map((r) => r.risk));
  const newRisks = target.analysis.risks.filter((r) => !baseRisks.has(r.risk));

  const readinessDelta =
    target.analysis.readinessAssessment.score - base.analysis.readinessAssessment.score;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Version History &amp; Comparison
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Compare snapshots of {project.analysis?.projectTitle || project.input.title} across
          re-analyses and manual edits.
        </p>
      </div>

      {/* Snapshot List */}
      <div className="br-card divide-y divide-slate-200 dark:divide-slate-800">
        {versions.map((v, i) => (
          <div
            key={v.versionId}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Version {v.versionNumber} · {v.note}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {new Date(v.createdAt).toLocaleString()} · Readiness{' '}
                {v.analysis.readinessAssessment.score}% · Confirmed{' '}
                {v.analysis.confirmedRequirements.length} · Risks {v.analysis.risks.length}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setBaseIdx(i)}
                className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer font-semibold ${
                  baseIdx === i
                    ? 'border-[#2447A8] bg-[#2447A8] text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Base
              </button>
              <button
                type="button"
                onClick={() => setTargetIdx(i)}
                className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer font-semibold ${
                  targetIdx === i
                    ? 'border-[#2447A8] bg-[#2447A8] text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Compare
              </button>
              <button
                type="button"
                onClick={() => onRestoreVersion(v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Restore</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Panel */}
      <div className="br-card p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Diff: Version {base.versionNumber} → Version {target.versionNumber}
          </h2>
          <span
            className={`font-mono text-xs font-semibold tabular-nums ${
              readinessDelta > 0
                ? 'text-[#067647]'
                : readinessDelta < 0
                ? 'text-[#B42318]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Readiness Change: {readinessDelta >= 0 ? `+${readinessDelta}` : readinessDelta} pts
          </span>
        </div>

        {/* Requirements Diff Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <h3 className="text-xs font-bold text-[#067647] mb-2">
              Added Requirements ({addedConfirmed.length})
            </h3>
            {addedConfirmed.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No new requirements added.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {addedConfirmed.map((r) => (
                  <li key={r.id}>
                    <strong className="text-slate-900 dark:text-slate-100">{r.title}</strong> — {r.description}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#B54708] mb-2">
              Modified Requirements ({modifiedConfirmed.length})
            </h3>
            {modifiedConfirmed.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No existing requirements modified.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {modifiedConfirmed.map((r) => (
                  <li key={r.id}>
                    <strong className="text-slate-900 dark:text-slate-100">{r.title}</strong> ({r.priority}) —{' '}
                    {r.description}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#B42318] mb-2">
              Removed Requirements ({removedConfirmed.length})
            </h3>
            {removedConfirmed.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No requirements removed.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {removedConfirmed.map((r) => (
                  <li key={r.id}>{r.title}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Scope & Risk Changes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2">
              Changed Scope ({addedScope.length + removedScope.length})
            </h3>
            {addedScope.length === 0 && removedScope.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No In-Scope items changed between versions.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {addedScope.map((s, i) => (
                  <li key={`add-${i}`} className="text-[#067647] font-medium">
                    + Added: {s}
                  </li>
                ))}
                {removedScope.map((s, i) => (
                  <li key={`rem-${i}`} className="text-[#B42318] font-medium">
                    − Removed: {s}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2">
              Newly Identified Risks ({newRisks.length})
            </h3>
            {newRisks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No new risks added in target version.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#B54708]">
                {newRisks.map((r) => (
                  <li key={r.id}>
                    <strong>{r.category}:</strong> {r.risk} ({r.impact})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Missing Gaps</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {base.analysis.missingRequirements.length} →{' '}
              {target.analysis.missingRequirements.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Ambiguities</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {base.analysis.ambiguousRequirements.length} →{' '}
              {target.analysis.ambiguousRequirements.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Functional Reqs</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {base.analysis.functionalRequirements.length} →{' '}
              {target.analysis.functionalRequirements.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Open Questions</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {base.analysis.clientQuestions.filter((q) => !q.answered).length} →{' '}
              {target.analysis.clientQuestions.filter((q) => !q.answered).length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
