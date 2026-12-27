import { RotateCcw, GitCompare, BookMarked } from 'lucide-react';
import { useWorkedExampleStore } from '../store/useWorkedExampleStore';
import type { ActiveElement } from '../types/structural';

interface ActiveExampleBannerProps {
  activeElement: ActiveElement;
  appVersion: string;
  gitSha: string;
  /** Pass serialized active inputs/state to trigger reactive diff computation */
  stateFingerprint: string;
  onOpenLibrary: () => void;
}

export function ActiveExampleBanner({
  activeElement,
  appVersion,
  gitSha,
  stateFingerprint: _fp,
  onOpenLibrary,
}: ActiveExampleBannerProps) {
  const { getActiveExample, getActiveDiffs, restoreExampleForElement } = useWorkedExampleStore();
  const example = getActiveExample(activeElement);
  if (!example) return null;

  const diffs = getActiveDiffs(activeElement);
  const modified = diffs.length > 0;

  return (
    <>
      {/* Screen banner */}
      <div
        data-testid="active-example-banner"
        className={`print:hidden flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-xs ${
          modified
            ? 'border-amber-500/40 bg-amber-950/30 text-amber-100'
            : 'border-sky-500/30 bg-sky-950/25 text-sky-100'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <BookMarked className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span className="font-mono font-bold text-sky-300" data-testid="active-example-id">
            {example.id}
          </span>
          <span className="text-slate-300">
            {example.titleZh}
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            ({example.revision} · v{appVersion} · {example.stationHint})
          </span>
          {modified ? (
            <span
              data-testid="active-example-diff-badge"
              className="inline-flex items-center gap-1 rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300"
            >
              <GitCompare className="h-3 w-3" /> 已修改 {diffs.length} 項 Modified:
              {diffs.slice(0, 3).map((d) => (
                <span key={d.path} className="font-mono text-amber-100">
                  {d.path.replace(/^inputs\./, '')}: {d.baseline}→{d.current}
                </span>
              ))}
              {diffs.length > 3 && <span>+{diffs.length - 3}</span>}
            </span>
          ) : (
            <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              基準一致 Exact Baseline
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {modified && (
            <button
              type="button"
              data-testid="restore-active-example"
              onClick={() => restoreExampleForElement(activeElement)}
              className="inline-flex items-center gap-1 rounded border border-amber-500/50 bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/30"
            >
              <RotateCcw className="h-3 w-3" /> 還原此例 / Restore {example.id}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLibrary}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 hover:border-sky-500 hover:text-white"
          >
            切換算例 / Switch
          </button>
        </div>
      </div>

      {/* Print-only A4 Example Metadata Header */}
      <div
        data-testid="print-example-header"
        className="hidden print:block print:bg-white border-b border-slate-400 pb-2 mb-3 text-xs text-black"
      >
        <div className="font-bold">
          算例識別 Example ID: {example.id} ({example.revision}) · HKStructViz v{appVersion} ({gitSha}) · 作用位置 Station: {example.stationHint}
        </div>
        <div>
          {example.titleZh} / {example.titleEn}
          {modified
            ? ` — [已修改 Modified: ${diffs.map((d) => `${d.path.replace(/^inputs\./, '')} ${d.baseline}→${d.current}`).join(', ')}]`
            : ' — [基準一致 Exact Baseline]'}
        </div>
      </div>
    </>
  );
}
