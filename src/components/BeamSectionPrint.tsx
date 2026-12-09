import { useBeamStore } from '../store/useBeamStore';
import { resolveBeamSection, beamSideAvailability, beamSideLabel } from '../engine/beamSectionSelection';
import type { BeamAnalysisResult } from '../types/structural';
export function BeamSectionPrint({ result }: { result: BeamAnalysisResult }) {
  const x = useBeamStore(state => state.hoverX);
  const identity = useBeamStore(state => state.selectedSection);
  const unavailable = useBeamStore(state => state.sectionUnavailable);
  const section = resolveBeamSection(result, x, identity);
  if (unavailable) return <div data-testid="beam-print-station-unavailable" className="border p-2 my-2">{unavailable}</div>;
  if (!section) return null;
  const { sample } = section;
  return <div data-testid="beam-print-station" data-station-id={section.stationId} data-x-m={sample.x} data-revision={section.revision} data-case-id={section.caseId} data-index={section.index} data-side={section.side} className="border p-2 my-2 font-mono break-inside-avoid">
    <div className="whitespace-nowrap">{section.caseId === 'envelope' ? 'Independent envelope section' : 'Same section'} · {section.caseId} · #{section.index} / {section.side} · x={sample.x.toFixed(2)} m</div>
    <div className="whitespace-nowrap">M={sample.M.toFixed(2)} kN·m · V={sample.V.toFixed(2)} kN · N={sample.N.toFixed(2)} kN (+C/−T)</div>
    <div>{section.caseId === 'envelope' ? '獨立包絡截面' : '同一截面'} · <span data-testid="beam-print-station-side" data-side={section.side}>{beamSideLabel(section.side)}</span></div>
    {beamSideAvailability(result, sample.x) && <div data-testid="beam-print-station-side-availability">{beamSideAvailability(result, sample.x)}</div>}
    {section.caseId === 'envelope' && <div>各項獨立包絡；非同工況同時作用。 Independent action envelopes; not a same-case simultaneous action set.</div>}
  </div>;
}
