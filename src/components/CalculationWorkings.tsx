import type { TraceableStep } from '../types/structural';
import { MathBlock } from './MathBlock';

/** The same solver-supplied arithmetic is displayed in the drawer and on paper. */
export function CalculationWorkings({ groups, startIndex = 0 }: { groups: TraceableStep['workingGroups']; startIndex?: number }) {
  if (!groups?.length) return null;
  return <div className="space-y-2" aria-label="逐步驗算 Worked calculations">
    {groups.map((g, i) => <section key={g.id} data-working={g.id} tabIndex={-1}
      className="min-w-0 rounded border border-slate-700/70 bg-slate-950/60 p-2 print:rounded-none print:border-slate-300 print:bg-white">
      <h4 className="flex items-baseline gap-1.5 text-xs font-semibold text-slate-100 print:text-black">
        <span aria-hidden="true" className="font-mono text-[10px] text-sky-400 print:text-slate-500">{String(startIndex + i + 1).padStart(2, '0')}</span>
        <span className="min-w-0 break-words">{g.title}</span>
      </h4>
      {g.note && <p className="mt-1 text-[11px] leading-relaxed text-slate-400 print:text-slate-700">{g.note}</p>}
      {g.lines.length > 0 && <div className="mt-1 space-y-1">
        {g.lines.map((line, j) => <div key={j} className="overflow-x-auto text-xs text-sky-200 print:overflow-visible print:text-black">
          <MathBlock latex={line} />
        </div>)}
      </div>}
    </section>)}
  </div>;
}
