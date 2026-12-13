import { useState } from 'react';
import { GitCompare, RotateCcw } from 'lucide-react';
import type { ProjectRecord, ProjectVersion } from '../types/briefready';

interface VersionHistoryViewProps {
  project: ProjectRecord;
  onRestoreVersion: (version: ProjectVersion) => void;
}

export function VersionHistoryView({ project, onRestoreVersion }: VersionHistoryViewProps) {
  const versions = project.versions;
  const [baseIdx, setBaseIdx] = useState<number>(Math.max(0, versions.length - 2));
  const [targetIdx, setTargetIdx] = useState<number>(Math.max(0, versions.length - 1));

  if (versions.length === 0) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <GitCompare className="h-8 w-8 text-slate-400 mx-auto" />
        <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
          No version snapshots yet
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Versions are recorded automatically on initial analysis, client re-analysis, and manual
          saves.
        </p>
      </div>
    );
  }

  const base = versions[Math.min(baseIdx, versions.length - 1)];
  const target = versions[Math.min(targetIdx, versions.length - 1)];

  const baseConfirmedTitles = new Set(base.analysis.confirmedRequirements.map((r) => r.title));
  const addedConfirmed = target.analysis.confirmedRequirements.filter(
    (r) => !baseConfirmedTitles.has(r.title)
  );
  const targetConfirmedTitles = new Set(target.analysis.confirmedRequirements.map((r) => r.title));
  const removedConfirmed = base.analysis.confirmedRequirements.filter(
    (r) => !targetConfirmedTitles.has(r.title)
  );

  const readinessDelta =
    target.analysis.readinessAssessment.score - base.analysis.readinessAssessment.score;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Version History &amp; Comparison
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Compare snapshots of {project.analysis?.projectTitle || project.input.title} across
          re-analyses and manual edits.
        </p>
      </div>

      {/* Snapshot List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {versions.map((v, i) => (
          <div
            key={v.versionId}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Version {v.versionNumber} · {v.note}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {new Date(v.createdAt).toLocaleString()} · Readiness{' '}
                {v.analysis.readinessAssessment.score}% · Confirmed{' '}
                {v.analysis.confirmedRequirements.length} · Missing{' '}
                {v.analysis.missingRequirements.length}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setBaseIdx(i)}
                className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                  baseIdx === i
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Base
              </button>
              <button
                type="button"
                onClick={() => setTargetIdx(i)}
                className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                  targetIdx === i
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Compare
              </button>
              <button
                type="button"
                onClick={() => onRestoreVersion(v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Restore</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Panel */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Diff: Version {base.versionNumber} → Version {target.versionNumber}
          </h2>
          <span
            className={`font-mono text-xs font-semibold tabular-nums ${
              readinessDelta > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : readinessDelta < 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-slate-500'
            }`}
          >
            Readiness Change: {readinessDelta >= 0 ? `+${readinessDelta}` : readinessDelta} pts
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div>
            <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
              Added Confirmed Requirements ({addedConfirmed.length})
            </h3>
            {addedConfirmed.length === 0 ? (
              <p className="text-xs text-slate-500">No new confirmed requirements added.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {addedConfirmed.map((r) => (
                  <li key={r.id}>
                    <strong>{r.title}</strong> — {r.description}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-red-700 dark:text-red-400 mb-2">
              Removed Confirmed Requirements ({removedConfirmed.length})
            </h3>
            {removedConfirmed.length === 0 ? (
              <p className="text-xs text-slate-500">No confirmed requirements removed.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {removedConfirmed.map((r) => (
                  <li key={r.id}>{r.title}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <p className="text-slate-500">Missing Gaps</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {base.analysis.missingRequirements.length} →{' '}
              {target.analysis.missingRequirements.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Ambiguities</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {base.analysis.ambiguousRequirements.length} →{' '}
              {target.analysis.ambiguousRequirements.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Functional Reqs</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {base.analysis.functionalRequirements.length} →{' '}
              {target.analysis.functionalRequirements.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Open Questions</p>
            <p className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {base.analysis.clientQuestions.filter((q) => !q.answered).length} →{' '}
              {target.analysis.clientQuestions.filter((q) => !q.answered).length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
