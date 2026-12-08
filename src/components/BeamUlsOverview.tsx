import type { BeamAnalysisResult, TraceableStep } from '../types/structural';
import { BeamUlsFactors } from './BeamUlsFactors';
import { MathBlock } from './MathBlock';
import { derivedFormulaTitle } from './ProvenanceKey';

export function BeamUlsOverview({ result, step }: { result: BeamAnalysisResult; step: TraceableStep }) {
  return <div className="min-w-0 space-y-2" data-testid="beam-uls-overview">
    <section className="rounded-md border border-slate-800 bg-slate-950/80 p-2 print:border-slate-400 print:bg-white" data-testid="beam-uls-formula">
      <h4 className="mb-1 text-[11px] font-medium text-slate-400 print:text-black">{derivedFormulaTitle(step.formulaKind)}</h4>
      <MathBlock latex={step.formulaLatex} className="text-sm text-slate-100 print:text-black" />
    </section>
    <BeamUlsFactors result={result} />
  </div>;
}
