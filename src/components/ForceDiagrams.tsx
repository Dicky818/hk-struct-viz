import { useMemo, type MouseEvent } from 'react';
import { adjacentBeamSection, beamSideAvailability, beamSideLabel, emitBeamSelection, parseBeamStationCoordinate, resolveBeamSection, selectBeamSection, type BeamSectionIdentity } from '../engine/beamSectionSelection';
import type {
  BeamAnalysisResult,
  BeamEndSupport,
  BeamInputs,
  Language,
} from '../types/structural';
import { UI_STRINGS } from '../i18n/translations';

interface ForceDiagramsProps {
  lang: Language;
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  hoverX: number | null;
  onHoverX: (x: number | null) => void;
  selectedSection?: BeamSectionIdentity | null;
  onSelectSection?: (section: NonNullable<ReturnType<typeof selectBeamSection>>) => void;
  onSelectLoadCase: (id: 'envelope' | string) => void;
}

const W = 520;
const H = 148;
const PAD_L = 50;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 26;

export function ForceDiagrams({
  lang,
  inputs,
  result,
  hoverX,
  onHoverX,
  onSelectLoadCase,
  selectedSection,
  onSelectSection,
}: ForceDiagramsProps) {
  const t = UI_STRINGS[lang];
  const L = result.totalLengthM;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const midY = PAD_T + plotH / 2;

  const hasMultipleCases = result.loadCaseResults.length > 1;
  const isEnvelopeMode = result.activeLoadCaseId === 'envelope';

  const xToPx = (x: number) => PAD_L + (L > 0 ? (x / L) * plotW : 0);

  const handleMouseMove = (e: MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const xVal = ((relX - PAD_L) / plotW) * L;
    const selected = selectBeamSection(result, xVal);
    if (selected) {
      if (selected.stationId !== section?.stationId) emitBeamSelection('svg', result, hoverX, selected.sample.x, { diagram: e.currentTarget.dataset.diagram, client: [e.clientX, e.clientY] }, selectedSection);
      onHoverX(selected.sample.x);
    }
  };

  const maxM = Math.max(result.governingMoment_kNm, result.flexure.Mu_cap_kNm * 0.6, 10) * 1.18;
  const maxV = Math.max(result.maxShear_kN, 10) * 1.18;
  const maxN = Math.max(Math.abs(result.Nd_kN) * 1.35, result.axialIgnoreLimit_kN * 0.5, 50);

  // BMD: Tension-side-down (positive sagging M plots DOWNWARD +Y in SVG)
  const mToPx = (m: number) => midY + (m / maxM) * (plotH * 0.44);
  const vToPx = (v: number) => midY - (v / maxV) * (plotH * 0.44);
  const nToPx = (n: number) => midY - (n / maxN) * (plotH * 0.42);

  const buildPath = (fn: (s: (typeof result.stations)[number]) => number) =>
    result.stations
      .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xToPx(s.x).toFixed(1)} ${fn(s).toFixed(1)}`)
      .join(' ');

  const buildArea = (fn: (s: (typeof result.stations)[number]) => number) =>
    `${buildPath(fn)} L ${xToPx(L).toFixed(1)} ${midY.toFixed(1)} L ${xToPx(0).toFixed(1)} ${midY.toFixed(1)} Z`;

  const buildBandPolygon = (
    topFn: (s: (typeof result.stations)[number]) => number,
    botFn: (s: (typeof result.stations)[number]) => number
  ) => {
    const fwd = result.stations
      .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xToPx(s.x).toFixed(1)} ${topFn(s).toFixed(1)}`)
      .join(' ');
    const rev = [...result.stations]
      .reverse()
      .map((s) => `L ${xToPx(s.x).toFixed(1)} ${botFn(s).toFixed(1)}`)
      .join(' ');
    return `${fwd} ${rev} Z`;
  };

  // Solver-dependent paths are stable while only the synchronized cursor moves.
  const paths = useMemo(() => ({
    p0: buildBandPolygon((s) => mToPx(s.M_envMin), (s) => mToPx(s.M_envMax)),
    p1: buildPath((s) => mToPx(s.M_envMax)),
    p2: buildPath((s) => mToPx(s.M_envMin)),
    p3: buildPath((s) => mToPx(s.M)),
    p4: buildArea((s) => mToPx(s.M)),
    p6: buildBandPolygon((s) => vToPx(s.V_envMax), (s) => vToPx(s.V_envMin)),
    p7: buildPath((s) => vToPx(s.V_envMax)),
    p8: buildPath((s) => vToPx(s.V_envMin)),
    p9: buildPath((s) => vToPx(s.V)),
    p10: buildArea((s) => vToPx(s.V)),
    p12: buildBandPolygon((s) => nToPx(s.N_envMax), (s) => nToPx(s.N_envMin)),
    p13: buildPath((s) => nToPx(s.N)),
    p14: buildArea((s) => nToPx(s.N)),
  }), [result, maxM, maxV, maxN, L]);

  const section = resolveBeamSection(result, hoverX, selectedSection);
  const navigate = (direction: -1 | 1) => {
    const next = section && adjacentBeamSection(result, section, direction);
    if (!next) return;
    emitBeamSelection('control', result, hoverX, next.sample.x, { direction }, selectedSection, next);
    if (onSelectSection) onSelectSection(next);
    else onHoverX(next.sample.x);
  };
  const hovered = section?.sample ?? null;
  const d_m = result.d_mm / 1000;
  const V_vc_kN = (result.shear.vc_MPa * inputs.widthMm * result.d_mm) / 1e3;
  const V_vcvr_kN =
    ((result.shear.vc_MPa + result.shear.vr_MPa) * inputs.widthMm * result.d_mm) / 1e3;

  const renderSupportTicks = () =>
    result.supportPositionsM.map((sx, idx) => {
      const px = xToPx(sx);
      const isLeft = idx === 0;
      const isRight = idx === result.supportPositionsM.length - 1 && result.rightSupport !== 'free';
      const kind: BeamEndSupport = isLeft
        ? result.leftSupport
        : isRight
        ? result.rightSupport
        : 'pinned';
      const baseY = H - PAD_B;

      return (
        <g key={`sup-${idx}`}>
          <line
            x1={px}
            y1={PAD_T}
            x2={px}
            y2={baseY}
            stroke="#334155"
            strokeWidth={1}
            strokeDasharray="2 2"
          />
          {kind === 'fixed' ? (
            <g>
              <rect
                x={isLeft ? px - 4 : px}
                y={baseY - 7}
                width={4}
                height={14}
                fill="#F59E0B"
                fillOpacity={0.85}
              />
            </g>
          ) : kind === 'roller' ? (
            <g>
              <polygon
                points={`${px},${baseY} ${px - 3.5},${baseY + 5} ${px + 3.5},${baseY + 5}`}
                fill="#64748B"
              />
              <circle cx={px - 2} cy={baseY + 7.2} r={1.6} fill="#38BDF8" />
              <circle cx={px + 2} cy={baseY + 7.2} r={1.6} fill="#38BDF8" />
            </g>
          ) : (
            <polygon
              points={`${px},${baseY} ${px - 4},${baseY + 7} ${px + 4},${baseY + 7}`}
              fill="#64748B"
            />
          )}
        </g>
      );
    });

  const renderPointLoadMarker = () =>
    result.Pd_kN > 0.1 ? (
      <line
        x1={xToPx(result.pointLoadPosClampedM)}
        y1={PAD_T}
        x2={xToPx(result.pointLoadPosClampedM)}
        y2={H - PAD_B}
        stroke="#F43F5E"
        strokeWidth={1}
        strokeDasharray="3 3"
        strokeOpacity={0.55}
      />
    ) : null;

  return (
    <div className="flex flex-col gap-2">
      {/* Multi-Load-Case Envelope Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectLoadCase('envelope')}
            className={`rounded px-2 py-0.5 text-[11px] font-semibold border transition-colors ${
              isEnvelopeMode
                ? 'bg-rose-600 border-rose-400 text-white'
                : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            包絡 Envelope ({result.loadCaseResults.length})
          </button>
          {result.loadCaseResults.map((lc) => (
            <button
              key={lc.id}
              type="button"
              onClick={() => onSelectLoadCase(lc.id)}
              className={`rounded px-2 py-0.5 text-[11px] font-mono font-semibold border transition-colors ${
                result.activeLoadCaseId === lc.id
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title={lc.name}
            >
              {lc.id}
            </button>
          ))}
        </div>

        <div className="font-mono text-[11px] text-slate-300 flex flex-wrap items-center gap-2.5">
          {hovered ? (
            <>
              <span data-testid="beam-same-station" data-x-m={hovered.x} data-station-id={section?.stationId} data-case-id={section?.caseId} data-revision={section?.revision} data-index={section?.index} data-side={section?.side} className="text-sky-400 font-bold">x={hovered.x.toFixed(2)}m · {section?.caseId} · #{section?.index} / {section?.side}</span>
              <span data-testid="beam-station-side" data-side={section?.side}>{beamSideLabel(section!.side)}</span>
              {beamSideAvailability(result, hovered.x) && <span data-testid="beam-station-side-availability">{beamSideAvailability(result, hovered.x)}</span>}
              {isEnvelopeMode && <span data-testid="beam-station-mode">獨立包絡，非同工況同時作用 · Independent envelopes, not a same-case simultaneous action set</span>}
              <span className="text-rose-400">
                <span data-testid="beam-action-M" data-value={hovered.M}>M={hovered.M.toFixed(2)} kN·m{isEnvelopeMode ? " (independent envelope)" : ""}</span>
                {isEnvelopeMode && <> · range=[{hovered.M_envMin.toFixed(1)}, {hovered.M_envMax.toFixed(1)}] kN·m (independent envelope)</>}
              </span>
              <span className="text-emerald-400">
                <span data-testid="beam-action-V" data-value={hovered.V}>V={hovered.V.toFixed(2)} kN{isEnvelopeMode ? " (independent envelope)" : ""}</span>
                {isEnvelopeMode && <> · range=[{hovered.V_envMin.toFixed(1)}, {hovered.V_envMax.toFixed(1)}] kN (independent envelope)</>}
              </span>
              <span data-testid="beam-action-N" data-value={hovered.N}>N={hovered.N.toFixed(2)} kN (+C/−T){isEnvelopeMode ? " (independent envelope)" : ""}</span>
              <span className="text-sky-300">δ={hovered.deltaMm.toFixed(2)}mm</span>
            </>
          ) : (
            <>
              <span className="text-rose-300">
                M+={result.maxSagging_kNm.toFixed(1)} ({result.governingCaseSagging})
              </span>
              <span className="text-rose-400">
                M-={result.maxHogging_kNm.toFixed(1)} ({result.governingCaseHogging})
              </span>
              <span className="text-emerald-300">
                Vmax={result.maxShear_kN.toFixed(1)} ({result.governingCaseShear})
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-2 text-xs" data-testid="beam-station-controls">
        <label>截面 Station x (m) <input aria-label="Station x (m)" type="number" min={0} max={L} step={L / 60} value={hovered?.x ?? ''} onChange={e => { const v = parseBeamStationCoordinate(e.target.value); const s = selectBeamSection(result, v); if (s) { emitBeamSelection('control', result, hoverX, s.sample.x, undefined, selectedSection); onHoverX(s.sample.x); } }} className="w-20 bg-slate-900 border border-slate-700" /></label>
        <input aria-label="Station slider" type="range" min={0} max={L} step={L / 600} value={hovered?.x ?? 0} onChange={e => onHoverX(selectBeamSection(result, Number(e.target.value))?.sample.x ?? null)} />
        {[0, L / 2, L].map(x => <button key={x} onClick={() => onHoverX(selectBeamSection(result, x)?.sample.x ?? null)} className="border border-slate-700 px-2 py-1">{x.toFixed(2)} m</button>)}
        <button data-testid="beam-station-previous" disabled={!section} onClick={() => navigate(-1)}>← Previous sample</button>
        <button data-testid="beam-station-next" disabled={!section} onClick={() => navigate(1)}>Next sample →</button>
      </div>

      {/* 3 Diagrams Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-2">
        {/* 1. BMD */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
            <span className="font-semibold text-rose-400">{t.bmdTitle}</span>
            <span className="font-mono text-slate-300">
              M = {result.governingMoment_kNm.toFixed(1)} kN·m
              {result.spanLengthsM.length === 1 &&
                result.leftSupport === 'pinned' &&
                result.rightSupport === 'roller' &&
                inputs.tdlGkPeak === 0 &&
                inputs.tdlQkPeak === 0 &&
                inputs.pointLoadGk === 0 &&
                inputs.pointLoadQk === 0 && (
                  <span className="text-slate-400"> (0.125wL²)</span>
                )}
              <span className="text-slate-400"> · Cap Mu = {result.flexure.Mu_cap_kNm.toFixed(1)}</span>
            </span>
          </div>
          <svg
            data-diagram="BMD"
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair select-none"
            onMouseMove={handleMouseMove}
            onClick={handleMouseMove}
          >
            {renderSupportTicks()}
            {renderPointLoadMarker()}
            <line x1={PAD_L} y1={midY} x2={W - PAD_R} y2={midY} stroke="#475569" strokeWidth={1} />
            {result.flexure.Mu_cap_kNm < maxM && (
              <>
                <line
                  x1={PAD_L}
                  y1={mToPx(result.flexure.Mu_cap_kNm)}
                  x2={W - PAD_R}
                  y2={mToPx(result.flexure.Mu_cap_kNm)}
                  stroke="#FB7185"
                  strokeDasharray="4 3"
                  strokeOpacity={0.55}
                />
                <line
                  x1={PAD_L}
                  y1={mToPx(-result.flexure.Mu_cap_kNm)}
                  x2={W - PAD_R}
                  y2={mToPx(-result.flexure.Mu_cap_kNm)}
                  stroke="#FB7185"
                  strokeDasharray="4 3"
                  strokeOpacity={0.55}
                />
              </>
            )}

            {hasMultipleCases ? (
              <>
                {/* Shaded Envelope Band */}
                <path
                  d={paths.p0}
                  fill="#F43F5E"
                  fillOpacity={0.22}
                />
                <path
                  d={paths.p1}
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth={isEnvelopeMode ? 2 : 1.2}
                  strokeDasharray={isEnvelopeMode ? undefined : '3 2'}
                />
                <path
                  d={paths.p2}
                  fill="none"
                  stroke="#FB7185"
                  strokeWidth={isEnvelopeMode ? 2 : 1.2}
                  strokeDasharray={isEnvelopeMode ? undefined : '3 2'}
                />
                {!isEnvelopeMode && (
                  <path
                    d={paths.p3}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={2.2}
                  />
                )}
              </>
            ) : (
              <>
                <path d={paths.p4} fill="#F43F5E" fillOpacity={0.22} />
                <path d={paths.p3} fill="none" stroke="#F43F5E" strokeWidth={2} />
              </>
            )}

            {section && (
              <line
                x1={xToPx(section!.sample.x)}
                y1={PAD_T}
                x2={xToPx(section!.sample.x)}
                y2={H - PAD_B}
                stroke="#38BDF8"
                strokeWidth={1.5}
                strokeDasharray="3 2"
              />
            )}
            <text x={4} y={PAD_T + 8} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              -{maxM.toFixed(0)}
            </text>
            <text x={4} y={midY + 3} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              0
            </text>
            <text x={4} y={H - PAD_B} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              +{maxM.toFixed(0)}
            </text>
            <text x={PAD_L} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">
              0.00m
            </text>
            <text x={W - PAD_R - 34} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">
              {L.toFixed(2)}m
            </text>
          </svg>
        </div>

        {/* 2. SFD */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
            <span className="font-semibold text-emerald-400">{t.sfdTitle}</span>
            <span className="font-mono text-slate-300" data-testid="beam-sfd-header-readout">
              Vmax = {result.maxShear_kN.toFixed(1)} kN
              <span className="text-slate-400">
                {' '}· Vd = {result.shear.V_crit_kN.toFixed(1)} · Vc = {V_vc_kN.toFixed(1)} kN
              </span>
            </span>
          </div>
          <svg
            data-diagram="SFD"
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair select-none"
            onMouseMove={handleMouseMove}
            onClick={handleMouseMove}
          >
            {renderSupportTicks()}
            {renderPointLoadMarker()}
            <rect
              x={PAD_L}
              y={PAD_T}
              width={Math.max(4, xToPx(Math.min(d_m, L)) - PAD_L)}
              height={plotH}
              fill="#F59E0B"
              fillOpacity={0.12}
            />
            <line x1={PAD_L} y1={midY} x2={W - PAD_R} y2={midY} stroke="#475569" strokeWidth={1} />
            {V_vc_kN < maxV && (
              <line
                x1={PAD_L}
                y1={vToPx(V_vc_kN)}
                x2={W - PAD_R}
                y2={vToPx(V_vc_kN)}
                stroke="#10B981"
                strokeDasharray="3 3"
                strokeOpacity={0.5}
              />
            )}
            {V_vcvr_kN < maxV && (
              <line
                x1={PAD_L}
                y1={vToPx(V_vcvr_kN)}
                x2={W - PAD_R}
                y2={vToPx(V_vcvr_kN)}
                stroke="#F59E0B"
                strokeDasharray="3 3"
                strokeOpacity={0.55}
              />
            )}

            {hasMultipleCases ? (
              <>
                <path
                  d={paths.p6}
                  fill="#10B981"
                  fillOpacity={0.22}
                />
                <path
                  d={paths.p7}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth={isEnvelopeMode ? 2 : 1.2}
                  strokeDasharray={isEnvelopeMode ? undefined : '3 2'}
                />
                <path
                  d={paths.p8}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth={isEnvelopeMode ? 2 : 1.2}
                  strokeDasharray={isEnvelopeMode ? undefined : '3 2'}
                />
                {!isEnvelopeMode && (
                  <path
                    d={paths.p9}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={2.2}
                  />
                )}
              </>
            ) : (
              <>
                <path d={paths.p10} fill="#10B981" fillOpacity={0.22} />
                <path d={paths.p9} fill="none" stroke="#10B981" strokeWidth={2} />
              </>
            )}

            {section && (
              <line
                x1={xToPx(section!.sample.x)}
                y1={PAD_T}
                x2={xToPx(section!.sample.x)}
                y2={H - PAD_B}
                stroke="#38BDF8"
                strokeWidth={1.5}
                strokeDasharray="3 2"
              />
            )}
            <text x={4} y={PAD_T + 8} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              +{maxV.toFixed(0)}
            </text>
            <text x={4} y={midY + 3} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              0
            </text>
            <text x={4} y={H - PAD_B} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              -{maxV.toFixed(0)}
            </text>
            <text x={PAD_L} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">
              0m (d={d_m.toFixed(2)}m)
            </text>
            <text x={W - PAD_R - 34} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">
              {L.toFixed(2)}m
            </text>
          </svg>
        </div>

        {/* 3. AFD */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
            <span className="font-semibold text-amber-400">{t.afdTitle}</span>
            <span className="font-mono text-slate-300" data-testid="beam-afd-header-readout">
              Nd = {result.Nd_kN.toFixed(1)} kN
              <span className="text-slate-400"> · Limit 0.1fcuAc = {result.axialIgnoreLimit_kN.toFixed(0)} kN</span>
            </span>
          </div>
          <svg
            data-diagram="AFD"
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair select-none"
            onMouseMove={handleMouseMove}
            onClick={handleMouseMove}
          >
            {renderSupportTicks()}
            <line x1={PAD_L} y1={midY} x2={W - PAD_R} y2={midY} stroke="#475569" strokeWidth={1} />
            {result.axialIgnoreLimit_kN < maxN && (
              <line
                x1={PAD_L}
                y1={nToPx(result.axialIgnoreLimit_kN)}
                x2={W - PAD_R}
                y2={nToPx(result.axialIgnoreLimit_kN)}
                stroke="#EF4444"
                strokeDasharray="4 3"
                strokeOpacity={0.75}
              />
            )}
            {hasMultipleCases ? (
              <>
                <path
                  d={paths.p12}
                  fill="#F59E0B"
                  fillOpacity={0.22}
                />
                <path
                  d={paths.p13}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2}
                />
              </>
            ) : (
              <>
                <path d={paths.p14} fill="#F59E0B" fillOpacity={0.25} />
                <path d={paths.p13} fill="none" stroke="#F59E0B" strokeWidth={2} />
              </>
            )}
            {section && (
              <line
                x1={xToPx(section!.sample.x)}
                y1={PAD_T}
                x2={xToPx(section!.sample.x)}
                y2={H - PAD_B}
                stroke="#38BDF8"
                strokeWidth={1.5}
                strokeDasharray="3 2"
              />
            )}
            <text x={4} y={PAD_T + 8} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              +{maxN.toFixed(0)}
            </text>
            <text x={4} y={midY + 3} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              0
            </text>
            <text x={4} y={H - PAD_B} fill="#94A3B8" fontSize={10} fontFamily="monospace">
              -{maxN.toFixed(0)}
            </text>
            <text x={PAD_L} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">
              Nd = {result.Nd_kN.toFixed(2)} kN
            </text>
            <text x={W - PAD_R - 34} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">
              {L.toFixed(2)}m
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
