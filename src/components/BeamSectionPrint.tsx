import { useBeamStore } from '../store/useBeamStore';
import { selectBeamSection } from '../engine/beamSectionSelection';
import type { BeamAnalysisResult } from '../types/structural';
export function BeamSectionPrint({ result }: { result: BeamAnalysisResult }) {
  const x = useBeamStore(state => state.hoverX);
  const section = selectBeamSection(result, x);
  if (!section) return null;
  const { sample } = section;
  return <div data-testid="beam-print-station" data-station-id={section.stationId} data-x-m={sample.x} className="border p-2 my-2 font-mono">
    Same section / 同一截面 · {section.caseId} · #{section.index} / {section.side} · x={sample.x.toFixed(2)} m<br />
    M={sample.M.toFixed(2)} kN·m · V={sample.V.toFixed(2)} kN · N={sample.N.toFixed(2)} kN (+C/−T)
    {section.caseId === 'envelope' && <div>Independent action envelopes; not a simultaneous action set.</div>}
  </div>;
}
