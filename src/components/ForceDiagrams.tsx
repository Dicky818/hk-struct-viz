import type { MouseEvent } from 'react';
import type { BeamAnalysisResult, BeamInputs, Language } from '../types/structural';
import { UI_STRINGS } from '../i18n/translations';

interface ForceDiagramsProps {
  lang: Language;
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  hoverX: number | null;
  onHoverX: (x: number | null) => void;
}

const W = 520;
const H = 142;
const PAD_L = 50;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 24;

function getStationAtX(result: BeamAnalysisResult, x: number) {
  const s = result.stations;
  if (s.length === 0) return null;
  let best = s[0];
  let bestDist = Math.abs(s[0].x - x);
  for (let i = 1; i < s.length; i++) {
    const dist = Math.abs(s[i].x - x);
    if (dist < bestDist) {
      bestDist = dist;
      best = s[i];
    }
  }
  return best;
}

export function ForceDiagrams({ lang, inputs, result, hoverX, onHoverX }: ForceDiagramsProps) {
  const t = UI_STRINGS[lang];
  const L = result.totalLengthM;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const midY = PAD_T + plotH / 2;

  const xToPx = (x: number) => PAD_L + (L > 0 ? (x / L) * plotW : 0);

  const handleMouseMove = (e: MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const xVal = ((relX - PAD_L) / plotW) * L;
    if (xVal >= 0 && xVal <= L) {
      onHoverX(xVal);
    } else {
      onHoverX(null);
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

  const hovered = hoverX !== null ? getStationAtX(result, hoverX) : null;
  const d_m = result.d_mm / 1000;
  const V_vc_kN = (result.shear.vc_MPa * inputs.widthMm * result.d_mm) / 1e3;
  const V_vcvr_kN =
    ((result.shear.vc_MPa + result.shear.vr_MPa) * inputs.widthMm * result.d_mm) / 1e3;

  const renderSupportTicks = () =>
    result.supportPositionsM.map((sx, idx) => (
      <g key={`sup-${idx}`}>
        <line
          x1={xToPx(sx)}
          y1={PAD_T}
          x2={xToPx(sx)}
          y2={H - PAD_B}
          stroke="#334155"
          strokeWidth={1}
          strokeDasharray="2 2"
        />
        <polygon
          points={`${xToPx(sx)},${H - PAD_B} ${xToPx(sx) - 3.5},${H - PAD_B + 6} ${xToPx(sx) + 3.5},${H - PAD_B + 6}`}
          fill="#64748B"
        />
      </g>
    ));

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
      {/* Live Synchronized Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-1.5 text-xs font-mono">
        <span className="text-slate-400">
          {hovered ? (
            <>
              {t.hoverSectionPos} <strong className="text-sky-400">x = {hovered.x.toFixed(2)} m</strong>
            </>
          ) : (
            t.hoverPrompt
          )}
        </span>
        {hovered ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-rose-400">M = {hovered.M.toFixed(2)} kNm</span>
            <span className="text-emerald-400">V = {hovered.V.toFixed(2)} kN</span>
            <span className="text-amber-400">N = {hovered.N.toFixed(2)} kN</span>
            <span className="text-sky-300">δ ≈ {hovered.deltaMm.toFixed(2)} mm</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 text-slate-300">
            <span>M+ = {result.maxSagging_kNm.toFixed(2)} kNm</span>
            <span>M- = {result.maxHogging_kNm.toFixed(2)} kNm</span>
            <span>Vmax = {result.maxShear_kN.toFixed(2)} kN</span>
          </div>
        )}
      </div>

      {/* 3 Diagrams Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-2">
        {/* 1. BMD */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-rose-400">{t.bmdTitle}</span>
            <span className="font-mono text-slate-400">Mu ≈ {result.flexure.Mu_cap_kNm.toFixed(1)}</span>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair select-none"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => onHoverX(null)}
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
                  strokeOpacity={0.6}
                />
                <line
                  x1={PAD_L}
                  y1={mToPx(-result.flexure.Mu_cap_kNm)}
                  x2={W - PAD_R}
                  y2={mToPx(-result.flexure.Mu_cap_kNm)}
                  stroke="#FB7185"
                  strokeDasharray="4 3"
                  strokeOpacity={0.6}
                />
              </>
            )}
            <path d={buildArea((s) => mToPx(s.M))} fill="#F43F5E" fillOpacity={0.22} />
            <path d={buildPath((s) => mToPx(s.M))} fill="none" stroke="#F43F5E" strokeWidth={2} />
            {hoverX !== null && (
              <line x1={xToPx(hoverX)} y1={PAD_T} x2={xToPx(hoverX)} y2={H - PAD_B} stroke="#38BDF8" strokeWidth={1.5} strokeDasharray="3 2" />
            )}
            <text x={4} y={PAD_T + 8} fill="#94A3B8" fontSize={10} fontFamily="monospace">-{maxM.toFixed(0)}</text>
            <text x={4} y={midY + 3} fill="#94A3B8" fontSize={10} fontFamily="monospace">0</text>
            <text x={4} y={H - PAD_B} fill="#94A3B8" fontSize={10} fontFamily="monospace">+{maxM.toFixed(0)}</text>
            <text x={PAD_L} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">0.00m</text>
            <text x={W - PAD_R - 32} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">{L.toFixed(2)}m</text>
          </svg>
        </div>

        {/* 2. SFD */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-emerald-400">{t.sfdTitle}</span>
            <span className="font-mono text-slate-400">Vd = {result.shear.V_crit_kN.toFixed(1)} kN</span>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair select-none"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => onHoverX(null)}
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
              <line x1={PAD_L} y1={vToPx(V_vc_kN)} x2={W - PAD_R} y2={vToPx(V_vc_kN)} stroke="#10B981" strokeDasharray="3 3" strokeOpacity={0.5} />
            )}
            {V_vcvr_kN < maxV && (
              <line x1={PAD_L} y1={vToPx(V_vcvr_kN)} x2={W - PAD_R} y2={vToPx(V_vcvr_kN)} stroke="#F59E0B" strokeDasharray="3 3" strokeOpacity={0.55} />
            )}
            <path d={buildArea((s) => vToPx(s.V))} fill="#10B981" fillOpacity={0.22} />
            <path d={buildPath((s) => vToPx(s.V))} fill="none" stroke="#10B981" strokeWidth={2} />
            {hoverX !== null && (
              <line x1={xToPx(hoverX)} y1={PAD_T} x2={xToPx(hoverX)} y2={H - PAD_B} stroke="#38BDF8" strokeWidth={1.5} strokeDasharray="3 2" />
            )}
            <text x={4} y={PAD_T + 8} fill="#94A3B8" fontSize={10} fontFamily="monospace">+{maxV.toFixed(0)}</text>
            <text x={4} y={midY + 3} fill="#94A3B8" fontSize={10} fontFamily="monospace">0</text>
            <text x={4} y={H - PAD_B} fill="#94A3B8" fontSize={10} fontFamily="monospace">-{maxV.toFixed(0)}</text>
            <text x={PAD_L} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">0m (d={d_m.toFixed(2)}m)</text>
            <text x={W - PAD_R - 32} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">{L.toFixed(2)}m</text>
          </svg>
        </div>

        {/* 3. AFD */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-amber-400">{t.afdTitle}</span>
            <span className="font-mono text-slate-400">0.1fcuAc = {result.axialIgnoreLimit_kN.toFixed(0)}</span>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair select-none"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => onHoverX(null)}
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
            <path d={buildArea((s) => nToPx(s.N))} fill="#F59E0B" fillOpacity={0.25} />
            <path d={buildPath((s) => nToPx(s.N))} fill="none" stroke="#F59E0B" strokeWidth={2} />
            {hoverX !== null && (
              <line x1={xToPx(hoverX)} y1={PAD_T} x2={xToPx(hoverX)} y2={H - PAD_B} stroke="#38BDF8" strokeWidth={1.5} strokeDasharray="3 2" />
            )}
            <text x={4} y={PAD_T + 8} fill="#94A3B8" fontSize={10} fontFamily="monospace">+{maxN.toFixed(0)}</text>
            <text x={4} y={midY + 3} fill="#94A3B8" fontSize={10} fontFamily="monospace">0</text>
            <text x={4} y={H - PAD_B} fill="#94A3B8" fontSize={10} fontFamily="monospace">-{maxN.toFixed(0)}</text>
            <text x={PAD_L} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">Nd = {result.Nd_kN.toFixed(2)} kN</text>
            <text x={W - PAD_R - 32} y={H - 4} fill="#64748B" fontSize={9} fontFamily="monospace">{L.toFixed(2)}m</text>
          </svg>
        </div>
      </div>
    </div>
  );
}
