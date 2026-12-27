import { isSlabShearRelianceHeld } from '../engine/slabShearReliance';
import { SlabShearHoldNotice } from './SlabShearHold';
import { useState, type ComponentProps } from 'react';
import { useSlabStore } from '../store/useSlabStore';
import { Activity, Grid2x2, Target, Ruler } from 'lucide-react';
import type { Language } from '../types/structural';
import type { SlabAnalysisResult, SlabInputs, SlabSectionStation } from '../types/slab';

interface SlabAnalysisPanelProps {
  lang: Language;
  inputs: SlabInputs;
  result: SlabAnalysisResult;
  hoverPosX?: number | null;
  onHoverPosX?: (x: number | null) => void;
}

type SlabTab = 'forces' | 'plan' | 'punching' | 'sls';

function StripForceChart({
  title,
  stations,
  spanM,
  mode,
  hoverPos,
  onHover,
  summaryMeta,
}: {
  title: string;
  stations: SlabSectionStation[];
  spanM: number;
  mode: 'M' | 'V';
  hoverPos: number | null;
  onHover?: (x: number | null) => void;
  summaryMeta?: string;
}) {
  const W = 440;
  const H = 128;
  const padL = 42;
  const padR = 14;
  const padT = 18;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const zeroY = padT + plotH * 0.5;

  const vals = stations.map((s) => (mode === 'M' ? s.M_kNmPerM : s.V_kNPerM));
  const rawMaxAbs = vals.length > 0 ? Math.max(...vals.map((v) => Math.abs(v))) : 0;
  const maxAbs = Math.max(1, rawMaxAbs);

  const xScale = (pos: number) => padL + (pos / Math.max(0.1, spanM)) * plotW;
  // Engineering convention: BMD positive sagging DOWNWARD (+M -> +Y), SFD positive UPWARD
  const yScale = (val: number) =>
    mode === 'M'
      ? zeroY + (val / maxAbs) * (plotH * 0.44)
      : zeroY - (val / maxAbs) * (plotH * 0.44);

  const linePts = stations.map((s) => `${xScale(s.posM).toFixed(1)},${yScale(mode === 'M' ? s.M_kNmPerM : s.V_kNPerM).toFixed(1)}`);
  const polyPts = [
    `${padL},${zeroY}`,
    ...linePts,
    `${padL + plotW},${zeroY}`,
  ].join(' ');

  const hoveredStation =
    hoverPos !== null
      ? stations.reduce((best, cur) =>
          Math.abs(cur.posM - hoverPos) < Math.abs(best.posM - hoverPos) ? cur : best
        )
      : null;

  const strokeColor = mode === 'M' ? '#F43F5E' : '#38BDF8';
  const fillColor = mode === 'M' ? 'rgba(244,63,94,0.18)' : 'rgba(56,189,248,0.18)';

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] mb-1">
        <span className="font-semibold text-slate-200">{title}</span>
        {hoveredStation ? (
          <span className="font-mono text-sky-300">
            x={hoveredStation.posM.toFixed(2)}m ·{' '}
            {mode === 'M'
              ? `M=${hoveredStation.M_kNmPerM.toFixed(2)} kN·m/m`
              : `V=${hoveredStation.V_kNPerM.toFixed(2)} kN/m`}
          </span>
        ) : (
          <span
            className="font-mono text-slate-300"
            data-testid={mode === 'M' ? 'slab-bmd-header-readout' : 'slab-sfd-header-readout'}
          >
            {mode === 'M' ? 'Mmax' : 'Vmax'} = {rawMaxAbs.toFixed(2)}{' '}
            {mode === 'M' ? 'kN·m/m' : 'kN/m'}
            {summaryMeta && <span className="text-slate-400"> · {summaryMeta}</span>}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[118px] select-none cursor-crosshair"
        onMouseMove={(e) => {
          if (!onHover) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * W;
          const u = Math.min(1, Math.max(0, (px - padL) / plotW));
          onHover(u * spanM);
        }}
        onMouseLeave={() => onHover?.(null)}
      >
        {/* Zero axis */}
        <line x1={padL} y1={zeroY} x2={padL + plotW} y2={zeroY} stroke="#475569" strokeDasharray="3 3" />
        {/* Filled curve */}
        <polygon points={polyPts} fill={fillColor} />
        <polyline points={linePts.join(' ')} fill="none" stroke={strokeColor} strokeWidth={2} />

        {/* Labels */}
        <text x={padL - 4} y={padT + 4} textAnchor="end" fontSize={9} fill="#94A3B8" fontFamily="monospace">
          {mode === 'M' ? `-${maxAbs.toFixed(0)}` : `+${maxAbs.toFixed(0)}`}
        </text>
        <text x={padL - 4} y={H - padB} textAnchor="end" fontSize={9} fill="#94A3B8" fontFamily="monospace">
          {mode === 'M' ? `+${maxAbs.toFixed(0)}` : `-${maxAbs.toFixed(0)}`}
        </text>
        <text x={padL} y={H - 5} fontSize={9} fill="#94A3B8" fontFamily="monospace">
          0.00m
        </text>
        <text x={padL + plotW} y={H - 5} textAnchor="end" fontSize={9} fill="#94A3B8" fontFamily="monospace">
          {spanM.toFixed(2)}m
        </text>

        {/* Synced Hover Vertical Line */}
        {hoveredStation && (
          <>
            <line
              x1={xScale(hoveredStation.posM)}
              y1={padT}
              x2={xScale(hoveredStation.posM)}
              y2={H - padB}
              stroke="#38BDF8"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <circle
              cx={xScale(hoveredStation.posM)}
              cy={yScale(mode === 'M' ? hoveredStation.M_kNmPerM : hoveredStation.V_kNPerM)}
              r={3.5}
              fill="#38BDF8"
            />
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * Tab 2: Plan View of Strips, Tributary Load Distribution & Waffle/Drop Layout.
 */
function SlabPlanMap({
  lang,
  inputs,
  result,
}: {
  lang: Language;
  inputs: SlabInputs;
  result: SlabAnalysisResult;
}) {
  const isEn = lang === 'en';
  const W = 440;
  const H = 255;
  const maxDim = Math.max(inputs.lxM, inputs.lyM);
  const scale = Math.min(310 / Math.max(1, inputs.lxM), 195 / Math.max(1, inputs.lyM));
  const rw = inputs.lxM * scale;
  const rh = inputs.lyM * scale;
  const x0 = (W - rw) / 2;
  const y0 = (H - rh) / 2;
  const shortPx = Math.min(rw, rh);
  const triOffset = shortPx * 0.5;

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr] gap-3 items-start">
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[240px]">
          {/* Main Slab Panel Outline */}
          <rect x={x0} y={y0} width={rw} height={rh} fill="#0F172A" stroke="#38BDF8" strokeWidth={2} />

          {/* Two-Way: Middle Strip (0.75l) + 45 deg Tributary Yield Lines */}
          {inputs.slabType === 'two-way' && (
            <>
              <rect
                x={x0 + rw * 0.125}
                y={y0 + rh * 0.125}
                width={rw * 0.75}
                height={rh * 0.75}
                fill="rgba(56,189,248,0.08)"
                stroke="#38BDF8"
                strokeDasharray="4 3"
              />
              {/* 45 deg tributary load distribution lines (Table 6.7) */}
              {rw >= rh ? (
                <>
                  <line x1={x0} y1={y0} x2={x0 + triOffset} y2={y0 + rh / 2} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0} y1={y0 + rh} x2={x0 + triOffset} y2={y0 + rh / 2} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0 + rw} y1={y0} x2={x0 + rw - triOffset} y2={y0 + rh / 2} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0 + rw} y1={y0 + rh} x2={x0 + rw - triOffset} y2={y0 + rh / 2} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0 + triOffset} y1={y0 + rh / 2} x2={x0 + rw - triOffset} y2={y0 + rh / 2} stroke="#F59E0B" strokeDasharray="3 3" />
                </>
              ) : (
                <>
                  <line x1={x0} y1={y0} x2={x0 + rw / 2} y2={y0 + triOffset} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0 + rw} y1={y0} x2={x0 + rw / 2} y2={y0 + triOffset} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0} y1={y0 + rh} x2={x0 + rw / 2} y2={y0 + rh - triOffset} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0 + rw} y1={y0 + rh} x2={x0 + rw / 2} y2={y0 + rh - triOffset} stroke="#F59E0B" strokeDasharray="3 3" />
                  <line x1={x0 + rw / 2} y1={y0 + triOffset} x2={x0 + rw / 2} y2={y0 + rh - triOffset} stroke="#F59E0B" strokeDasharray="3 3" />
                </>
              )}
              <text x={W / 2} y={H / 2 + 4} textAnchor="middle" fontSize={10} fill="#E2E8F0" fontWeight="bold">
                {isEn ? 'Middle Strip (0.75l)' : '中間板帶 (0.75l)'}
              </text>
            </>
          )}

          {/* Flat Slab: Column Strip & Middle Strip (Table 6.10) + Drop Panel */}
          {inputs.slabType === 'flat-slab' && result.flatSlab && (
            <>
              {/* Column strip shaded bands along top/bottom & left/right */}
              <rect
                x={x0}
                y={y0 + rh * 0.25}
                width={rw}
                height={rh * 0.5}
                fill="rgba(16,185,129,0.12)"
                stroke="#10B981"
                strokeDasharray="4 3"
              />
              {/* Drop Panel at column */}
              {inputs.hasDropPanel && (
                <rect
                  x={W / 2 - (inputs.dropSizeXmm / 1000) * scale * 0.5}
                  y={H / 2 - (inputs.dropSizeYmm / 1000) * scale * 0.5}
                  width={(inputs.dropSizeXmm / 1000) * scale}
                  height={(inputs.dropSizeYmm / 1000) * scale}
                  fill="rgba(56,189,248,0.16)"
                  stroke="#38BDF8"
                  strokeWidth={1.5}
                />
              )}
              <rect
                x={W / 2 - (inputs.colWidthXmm / 1000) * scale * 0.5}
                y={H / 2 - (inputs.colWidthYmm / 1000) * scale * 0.5}
                width={(inputs.colWidthXmm / 1000) * scale}
                height={(inputs.colWidthYmm / 1000) * scale}
                fill="#475569"
                stroke="#E2E8F0"
              />
              <text x={W / 2} y={y0 + 16} textAnchor="middle" fontSize={9.5} fill="#94A3B8">
                {isEn ? 'Middle Strip' : '跨中板帶'} ({result.flatSlab.negMidPct.toFixed(0)}% Neg / {result.flatSlab.posMidPct.toFixed(0)}% Pos)
              </text>
              <text x={W / 2} y={y0 + rh - 8} textAnchor="middle" fontSize={9.5} fill="#34D399">
                {isEn ? 'Column Strip' : '柱上板帶'} ({result.flatSlab.negColPct.toFixed(0)}% Neg / {result.flatSlab.posColPct.toFixed(0)}% Pos)
              </text>
            </>
          )}

          {/* Waffle Coffer Grid + Solid Head */}
          {inputs.slabType === 'waffle' && (
            <>
              {Array.from({ length: Math.min(14, Math.floor((inputs.lxM * 1000) / inputs.ribSpacingMm)) }).map((_, i) => {
                const gx = x0 + ((i + 1) * (inputs.ribSpacingMm / 1000)) * scale;
                if (gx >= x0 + rw) return null;
                return <line key={`vx-${i}`} x1={gx} y1={y0} x2={gx} y2={y0 + rh} stroke="#334155" strokeWidth={1.2} />;
              })}
              {inputs.waffleDirection === 'two-way' &&
                Array.from({ length: Math.min(14, Math.floor((inputs.lyM * 1000) / inputs.ribSpacingMm)) }).map((_, i) => {
                  const gy = y0 + ((i + 1) * (inputs.ribSpacingMm / 1000)) * scale;
                  if (gy >= y0 + rh) return null;
                  return <line key={`hz-${i}`} x1={x0} y1={gy} x2={x0 + rw} y2={gy} stroke="#334155" strokeWidth={1.2} />;
                })}
              <rect
                x={W / 2 - (inputs.solidHeadSizeMm / 1000) * scale * 0.5}
                y={H / 2 - (inputs.solidHeadSizeMm / 1000) * scale * 0.5}
                width={(inputs.solidHeadSizeMm / 1000) * scale}
                height={(inputs.solidHeadSizeMm / 1000) * scale}
                fill="rgba(245,158,11,0.2)"
                stroke="#F59E0B"
                strokeWidth={1.8}
              />
              <text x={W / 2} y={H / 2 + 4} textAnchor="middle" fontSize={9.5} fill="#FDE68A" fontWeight="bold">
                Solid Head ({(inputs.solidHeadSizeMm / 1000).toFixed(2)}m)
              </text>
            </>
          )}

          {/* One-Way Spanning Arrows */}
          {inputs.slabType === 'one-way' && (
            <>
              {[0.28, 0.5, 0.72].map((f, idx) => (
                <g key={idx}>
                  <line
                    x1={x0 + 18}
                    y1={y0 + rh * f}
                    x2={x0 + rw - 18}
                    y2={y0 + rh * f}
                    stroke="#F43F5E"
                    strokeWidth={2}
                  />
                  <polygon
                    points={`${x0 + rw - 14},${y0 + rh * f} ${x0 + rw - 23},${y0 + rh * f - 4} ${x0 + rw - 23},${y0 + rh * f + 4}`}
                    fill="#F43F5E"
                  />
                </g>
              ))}
              <text x={W / 2} y={y0 + 18} textAnchor="middle" fontSize={10} fill="#FDA4AF" fontWeight="bold">
                {isEn ? 'Primary One-Way Span (Lx)' : '單向主受力方向 (Lx)'}
              </text>
            </>
          )}

          {/* Transfer Plate 3D STM Plan Projection (Upper Col -> 4 Lower Podium Columns) */}
          {inputs.slabType === 'transfer-slab' && result.transferSlab && (
            <>
              {[
                [x0 + 14, y0 + 14],
                [x0 + rw - 14, y0 + 14],
                [x0 + 14, y0 + rh - 14],
                [x0 + rw - 14, y0 + rh - 14],
              ].map(([lxPos, lyPos], idx) => (
                <g key={`tp-plan-col-${idx}`}>
                  <line
                    x1={W / 2}
                    y1={H / 2}
                    x2={lxPos}
                    y2={lyPos}
                    stroke="#F59E0B"
                    strokeWidth={2.5}
                    strokeDasharray="5 3"
                  />
                  <rect
                    x={lxPos - 11}
                    y={lyPos - 11}
                    width={22}
                    height={22}
                    fill="#334155"
                    stroke="#38BDF8"
                    strokeWidth={1.5}
                  />
                </g>
              ))}
              <rect
                x={W / 2 - 14}
                y={H / 2 - 14}
                width={28}
                height={28}
                fill="rgba(244,63,94,0.35)"
                stroke="#F43F5E"
                strokeWidth={2}
              />
              <text x={W / 2} y={H / 2 + 28} textAnchor="middle" fontSize={9.5} fill="#FDE68A" fontWeight="bold">
                Upper Col ({result.transferSlab.N_up_ULS_kN.toFixed(0)} kN) → 4 Lower Cols (θ={result.transferSlab.thetaDeg.toFixed(1)}°)
              </text>
            </>
          )}

          {/* Dimensions */}
          <text x={W / 2} y={y0 - 6} textAnchor="middle" fontSize={10} fill="#94A3B8" fontFamily="monospace">
            Lx = {inputs.lxM.toFixed(2)} m (max={maxDim.toFixed(1)}m)
          </text>
          <text
            x={x0 - 8}
            y={H / 2}
            textAnchor="middle"
            fontSize={10}
            fill="#94A3B8"
            fontFamily="monospace"
            transform={`rotate(-90 ${x0 - 8} ${H / 2})`}
          >
            Ly = {inputs.lyM.toFixed(2)} m
          </text>
        </svg>
      </div>

      {/* Right Summary Box */}
      <div className="space-y-2 text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 space-y-1.5">
          <div className="font-bold text-sky-300">
            {isEn ? 'Strip & Tributary Engineering Summary' : '板帶與荷載傳遞摘要'}
          </div>
          {inputs.slabType === 'two-way' && result.twoWay && (
            <div className="space-y-1 font-mono text-[11px] text-slate-300">
              <div>ly / lx = {result.twoWay.ratioLyOverLx.toFixed(2)}</div>
              <div>βsx+ = {result.twoWay.betaSxPos.toFixed(3)} · βsx− = {result.twoWay.betaSxNeg.toFixed(3)}</div>
              <div>βsy+ = {result.twoWay.betaSyPos.toFixed(3)} · βsy− = {result.twoWay.betaSyNeg.toFixed(3)}</div>
              <div className="text-amber-300">
                {isEn ? 'Long-Edge Beam Load vsx:' : '長邊支承梁線荷載 vsx:'} {result.twoWay.beamLoadLongEdgeKNPerM.toFixed(1)} kN/m
              </div>
              <div className="text-amber-300">
                {isEn ? 'Short-Edge Beam Load vsy:' : '短邊支承梁線荷載 vsy:'} {result.twoWay.beamLoadShortEdgeKNPerM.toFixed(1)} kN/m
              </div>
              <div className="text-sky-300">
                {isEn ? 'Corner Torsion Steel:' : '角部抗扭配筋需求:'} {result.twoWay.cornerTorsionAsMm2PerM.toFixed(0)} mm²/m
              </div>
              {result.solidSlabShear?.edges && result.solidSlabShear.edges.length > 0 && (
                <div data-testid="two-way-edge-shear-summary" className="mt-1.5 pt-1.5 border-t border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold text-slate-200">
                    逐邊線抗剪檢核 / Per-Edge Shear (Table 6.7 & 6.8)
                  </div>
                  {result.solidSlabShear.edges.map((e) => {
                    const isGov = e.edgeId === result.solidSlabShear?.governingEdgeId;
                    return (
                      <div
                        key={e.edgeId}
                        data-edge-id={e.edgeId}
                        className={`flex items-center justify-between gap-2 text-[10px] ${
                          e.status === 'FAIL'
                            ? 'text-red-400'
                            : e.status === 'WARN'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        <span>
                          {isGov ? '★ ' : ''}
                          {e.edgeId} ({e.direction}/{e.tensionFace}, d={e.dMm.toFixed(0)}): V={e.shearKNPerM.toFixed(1)}
                        </span>
                        <span>
                          v/vc={e.vMPa.toFixed(3)}/{e.vcMPa.toFixed(3)} [{e.status}]
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {inputs.slabType === 'flat-slab' && result.flatSlab && (
            <div className="space-y-1 font-mono text-[11px] text-slate-300">
              <div>
                {isEn ? 'Col Strip Width:' : '柱上板帶寬度:'} {(result.flatSlab.colStripWidthXmm / 1000).toFixed(2)} m
              </div>
              <div>
                {isEn ? 'Mid Strip Width:' : '跨中板帶寬度:'} {(result.flatSlab.midStripWidthXmm / 1000).toFixed(2)} m
              </div>
              <div>
                {isEn ? 'Table 6.10 Neg Split:' : '負彎矩分配:'} {result.flatSlab.negColPct.toFixed(0)}% / {result.flatSlab.negMidPct.toFixed(0)}%
              </div>
              <div>
                {isEn ? 'Table 6.10 Pos Split:' : '正彎矩分配:'} {result.flatSlab.posColPct.toFixed(0)}% / {result.flatSlab.posMidPct.toFixed(0)}%
              </div>
              {result.flatSlab.edgeMtMaxKNm !== undefined && (
                <div className={result.flatSlab.edgeMtOk ? 'text-emerald-300' : 'text-red-400'}>
                  Eq. 6.39 Mt,max = {result.flatSlab.edgeMtMaxKNm.toFixed(1)} kNm (be={result.flatSlab.edgeBeMm?.toFixed(0)}mm)
                </div>
              )}
            </div>
          )}
          {inputs.slabType === 'waffle' && result.waffle.applicable && (
            <div className="space-y-1 font-mono text-[11px] text-slate-300">
              <div>sr = {inputs.ribSpacingMm} mm {result.waffle.ribSpacingOk ? '✓' : '✗ (>1500)'}</div>
              <div>
                h_rib = {result.waffle.ribDepthBelowFlangeMm} mm ≤ 4bw ({result.waffle.maxRibDepthMm} mm){' '}
                {result.waffle.ribDepthOk ? '✓' : '✗'}
              </div>
              <div>
                hf = {inputs.toppingMm} mm ≥ {result.waffle.minToppingMm.toFixed(0)} mm{' '}
                {result.waffle.toppingOk ? '✓' : '✗'}
              </div>
              <div className={result.waffle.ribShearStatus === 'PASS' ? 'text-emerald-300' : 'text-amber-300'}>
                Eq. 6.36 Rib v = {result.waffle.ribShearStressMPa.toFixed(2)} / vc = {result.waffle.ribVcMPa.toFixed(2)} MPa
              </div>
              <div className="text-sky-300">
                Topping Mesh ≥ {result.waffle.toppingMeshMinMm2PerM.toFixed(0)} mm²/m (Cl. 6.1.4.5)
              </div>
            </div>
          )}
          {inputs.slabType === 'one-way' && (
            <div className="space-y-1 font-mono text-[11px] text-slate-300">
              <div>n_ULS = {result.nUlsKPa.toFixed(2)} kPa</div>
              <div>Max M = {result.maxMomentKNmPerM.toFixed(2)} kNm/m</div>
              <div>Max V = {result.maxShearKNPerM.toFixed(2)} kN/m</div>
              <div>
                Eq. 6.35 Shear v = {result.slabShearStressMPa.toFixed(2)} / vc = {result.slabVcMPa.toFixed(2)} MPa
              </div>
            </div>
          )}
          {inputs.slabType === 'transfer-slab' && result.transferSlab && (
            <div className="space-y-1 font-mono text-[11px] text-slate-300">
              <div className="text-amber-300 font-semibold">
                N_up,ULS = {result.transferSlab.N_up_ULS_kN.toFixed(0)} kN · V_low = {result.transferSlab.V_lower_ULS_kN.toFixed(0)} kN
              </div>
              <div>
                Upper Punch v₀/v₁ = {result.transferSlab.upperPunching.v0FaceMPa.toFixed(2)} / {result.transferSlab.upperPunching.v1MPa.toFixed(2)} MPa (vc={result.transferSlab.upperPunching.vcMPa.toFixed(2)})
              </div>
              <div>
                Lower Punch v₀/v₁ = {result.transferSlab.lowerPunching.v0FaceMPa.toFixed(2)} / {result.transferSlab.lowerPunching.v1MPa.toFixed(2)} MPa (vc={result.transferSlab.lowerPunching.vcMPa.toFixed(2)})
              </div>
              <div className="text-sky-300">
                Cl. 6.9 STM: θ={result.transferSlab.thetaDeg.toFixed(1)}° · σs={result.transferSlab.sigmaStrutMPa.toFixed(2)}/{result.transferSlab.fceStrutMPa.toFixed(1)} MPa · As,tie={result.transferSlab.AsTieReqMm2PerM.toFixed(0)} mm²/m
              </div>
              <div>
                Bearing Up/Low = {result.transferSlab.sigmaBearUpperMPa.toFixed(2)} / {result.transferSlab.sigmaBearLowerMPa.toFixed(2)} ≤ {result.transferSlab.fcbBeddedMPa.toFixed(1)} MPa
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Tab 3: Scaled Multi-Perimeter Punching Shear Plan + Fig. 6.14 Opening Radial Projection.
 */
function PunchingPlanPanel({
  lang,
  inputs,
  result,
}: {
  lang: Language;
  inputs: SlabInputs;
  result: SlabAnalysisResult;
}) {
  const isEn = lang === 'en';
  const p = result.punching;

  if (!p.applicable) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-6 text-center text-xs text-slate-400">
        {isEn
          ? 'Switch to Flat Slab or Two-Way Waffle Slab to inspect HKCP-2020 Cl. 6.1.5.7 multi-perimeter punching shear & Fig. 6.14 opening projections.'
          : '切換至「無梁樓蓋 (Flat Slab)」或「雙向井字板 (Waffle)」即可檢視 HKCP-2020 Cl. 6.1.5.7 多圈沖切周長與 Fig. 6.14 開孔徑向扣減圖。'}
      </div>
    );
  }

  const W = 320;
  const H = 260;
  const cxCenter = W / 2;
  const cyCenter = H / 2;
  const outerRing = p.perimeters[p.perimeters.length - 1];
  const maxSpanMm = Math.max(
    outerRing ? Math.max(outerRing.rectWidthXmm, outerRing.rectWidthYmm) + 400 : 2500,
    inputs.hasOpening
      ? 2 * (Math.hypot(inputs.openingOffsetXmm, inputs.openingOffsetYmm) + Math.max(inputs.openingWidthXmm, inputs.openingWidthYmm))
      : 2200
  );
  const sc = (Math.min(W, H) - 44) / Math.max(800, maxSpanMm);

  // Fig. 6.14 opening tangent rays from column center
  const openX = cxCenter + inputs.openingOffsetXmm * sc;
  const openY = cyCenter - inputs.openingOffsetYmm * sc;
  const openW = inputs.openingWidthXmm * sc;
  const openH = inputs.openingWidthYmm * sc;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-3 items-start">
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[245px]">
          {/* 6d opening influence zone circle */}
          <circle
            cx={cxCenter}
            cy={cyCenter}
            r={Math.min(W * 0.47, (0.5 * p.cxEffMm + 6 * p.dEffMm) * sc)}
            fill="none"
            stroke="#334155"
            strokeDasharray="3 4"
          />

          {/* Drop Panel outline if enabled */}
          {inputs.slabType === 'flat-slab' && inputs.hasDropPanel && (
            <rect
              x={cxCenter - (inputs.dropSizeXmm * sc) / 2}
              y={cyCenter - (inputs.dropSizeYmm * sc) / 2}
              width={inputs.dropSizeXmm * sc}
              height={inputs.dropSizeYmm * sc}
              fill="rgba(56,189,248,0.06)"
              stroke="#38BDF8"
              strokeDasharray="5 3"
            />
          )}

          {/* Successive Punching Perimeters (u1=1.5d, u2=2.25d, ...) */}
          {p.perimeters.slice(1).map((ring) => {
            const rw = ring.rectWidthXmm * sc;
            const rh = ring.rectWidthYmm * sc;
            const rx =
              p.location === 'internal'
                ? cxCenter - rw / 2
                : cxCenter - (p.cxEffMm * sc) / 2;
            const ry =
              p.location === 'corner'
                ? cyCenter - (p.cyEffMm * sc) / 2
                : cyCenter - rh / 2;
            const col =
              ring.status === 'FAIL'
                ? '#EF4444'
                : ring.status === 'WARN'
                ? '#F59E0B'
                : '#10B981';

            return (
              <g key={ring.ringIndex}>
                <rect
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rh}
                  fill="none"
                  stroke={col}
                  strokeWidth={ring.ringIndex === 1 ? 2 : 1.3}
                  strokeDasharray={ring.status === 'PASS' ? '4 2' : undefined}
                />
                <text
                  x={rx + rw - 3}
                  y={ry + 10}
                  textAnchor="end"
                  fontSize={8.5}
                  fill={col}
                  fontFamily="monospace"
                >
                  {ring.distanceOverD.toFixed(2)}d
                </text>
              </g>
            );
          })}

          {/* Fig. 6.14 Opening & Radial Projection Rays */}
          {inputs.hasOpening && (
            <g>
              {/* Projection rays from centroid to opening corners */}
              {[
                [openX - openW / 2, openY - openH / 2],
                [openX + openW / 2, openY - openH / 2],
                [openX - openW / 2, openY + openH / 2],
                [openX + openW / 2, openY + openH / 2],
              ].map(([px, py], i) => {
                const ang = Math.atan2(py - cyCenter, px - cxCenter);
                return (
                  <line
                    key={i}
                    x1={cxCenter}
                    y1={cyCenter}
                    x2={cxCenter + Math.cos(ang) * 140}
                    y2={cyCenter + Math.sin(ang) * 140}
                    stroke="#F43F5E"
                    strokeOpacity={0.45}
                    strokeDasharray="2 2"
                  />
                );
              })}
              <rect
                x={openX - openW / 2}
                y={openY - openH / 2}
                width={openW}
                height={openH}
                fill="rgba(244,63,94,0.45)"
                stroke="#FDA4AF"
                strokeWidth={1.5}
              />
              <text x={openX} y={openY + 3} textAnchor="middle" fontSize={8} fill="#FFF" fontFamily="monospace">
                OPEN
              </text>
            </g>
          )}

          {/* Column Footprint u0 */}
          <rect
            x={cxCenter - (p.cxEffMm * sc) / 2}
            y={cyCenter - (p.cyEffMm * sc) / 2}
            width={p.cxEffMm * sc}
            height={p.cyEffMm * sc}
            fill="#475569"
            stroke="#F8FAFC"
            strokeWidth={1.5}
          />
          <text x={cxCenter} y={cyCenter + 3} textAnchor="middle" fontSize={8.5} fill="#F8FAFC" fontFamily="monospace">
            u₀
          </text>
        </svg>
        <div className="flex justify-between text-[10px] font-mono text-slate-400 px-1">
          <span>Veff={p.Veff_kN.toFixed(0)}kN (β={p.betaMomentFactor.toFixed(2)})</span>
          <span>vc={p.vcMPa.toFixed(2)} · vr={p.vrMPa.toFixed(2)} MPa</span>
        </div>
      </div>

      {/* Multi-Perimeter Engineering Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
        <table className="w-full text-[11px] font-mono">
          <thead className="bg-slate-900 text-slate-400 text-[10px]">
            <tr>
              <th className="p-1.5 text-left">{isEn ? 'Perimeter' : '臨界周長'}</th>
              <th className="p-1.5 text-right">u_eff (mm)</th>
              <th className="p-1.5 text-right">v (MPa)</th>
              <th className="p-1.5 text-right">v/vc</th>
              <th className="p-1.5 text-left">{isEn ? 'HKCP Rule' : '規範公式'}</th>
              <th className="p-1.5 text-right">ΣAsv (mm²)</th>
              <th className="p-1.5 text-center">{isEn ? 'Status' : '狀態'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {p.perimeters.map((r) => (
              <tr key={r.ringIndex} className="hover:bg-slate-900/50">
                <td className="p-1.5 text-slate-200">
                  {r.ringIndex === 0 ? 'u₀ (Face)' : `u${r.ringIndex} (${r.distanceOverD.toFixed(2)}d)`}
                </td>
                <td className="p-1.5 text-right text-slate-300">
                  {r.uEffMm.toFixed(0)}
                  {r.uOpeningDeductMm > 1 && (
                    <span className="text-rose-400 text-[9px] block">-{r.uOpeningDeductMm.toFixed(0)}</span>
                  )}
                </td>
                <td className="p-1.5 text-right font-semibold text-sky-300">{r.vMPa.toFixed(2)}</td>
                <td className="p-1.5 text-right text-slate-300">{r.vOverVc.toFixed(2)}</td>
                <td className="p-1.5 text-[10px] text-slate-400">
                  {r.regime === 'CRUSHING_FACE'
                    ? 'Eq. 6.42 vmax'
                    : r.regime === 'SAFE_NO_LINKS'
                    ? 'v ≤ vc (OK)'
                    : r.regime === 'EQ_6_44'
                    ? 'Eq. 6.44 (≤1.6vc)'
                    : r.regime === 'EQ_6_45'
                    ? 'Eq. 6.45 (≤2.0vc)'
                    : 'FAIL > 2vc'}
                </td>
                <td className="p-1.5 text-right text-emerald-300">
                  {r.sumAsvReqMm2 > 0
                    ? `${r.sumAsvReqMm2.toFixed(0)} (${r.numLegsSuggested}×T${inputs.punchLinkDia})`
                    : '—'}
                </td>
                <td className="p-1.5 text-center">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                      r.status === 'PASS'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : r.status === 'WARN'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {p.dropEdgeCheck && (
          <div className="p-2 border-t border-slate-800 text-[11px] font-mono flex justify-between items-center bg-slate-900/50">
            <span className="text-sky-300">
              {isEn ? 'Drop Panel Outer Perimeter (1.5d_slab):' : '托板外緣 1.5d_slab 沖切檢核：'}
            </span>
            <span className={p.dropEdgeCheck.status === 'PASS' ? 'text-emerald-300' : 'text-red-400'}>
              v_drop = {p.dropEdgeCheck.vDropMPa.toFixed(2)} / vc = {p.dropEdgeCheck.vcSlabMPa.toFixed(2)} MPa [{p.dropEdgeCheck.status}]
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Tab 4: SLS Deflection Ratio Gauge & Crack Width wk vs Bar Spacing Curve (Eq. 7.1-7.2).
 */
function SlsDeflectionCrackPanel({
  lang,
  result,
}: {
  lang: Language;
  result: SlabAnalysisResult;
}) {
  const isEn = lang === 'en';
  const defl = result.deflection;
  const cr = result.cracking;

  const W = 400;
  const H = 175;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const pw = W - padL - padR;
  const ph = H - padT - padB;

  const maxWk = Math.max(cr.wkLimitMm * 1.45, ...cr.spacingCurve.map((p) => p.wkMm), 0.35);
  const xMap = (sp: number) => padL + ((sp - 75) / (350 - 75)) * pw;
  const yMap = (wk: number) => padT + ph - (Math.min(maxWk, wk) / maxWk) * ph;

  const curvePts = cr.spacingCurve.map((pt) => `${xMap(pt.spacingMm).toFixed(1)},${yMap(pt.wkMm).toFixed(1)}`).join(' ');
  const curSpClamped = Math.min(350, Math.max(75, cr.actualSpacingMainMm));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {/* Deflection Card */}
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-sky-300">
            {isEn ? 'SLS Deflection Span/Depth (Table 7.3–7.5)' : 'SLS 撓度跨高比檢核 (Table 7.3–7.5)'}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-mono font-bold ${
              defl.status === 'PASS'
                ? 'bg-emerald-500/20 text-emerald-300'
                : defl.status === 'WARN'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-red-500/20 text-red-300'
            }`}
          >
            {defl.status}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-300">
              Actual l/d = <strong className="text-white">{defl.actualSpanOverD.toFixed(1)}</strong>
            </span>
            <span className="text-emerald-300">
              Allowable = <strong>{defl.allowableSpanOverD.toFixed(1)}</strong>
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                defl.utilRatio > 1 ? 'bg-red-500' : defl.utilRatio > 0.9 ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, defl.utilRatio * 100)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono text-slate-300 pt-1">
          <div className="rounded bg-slate-900 p-1.5">Basic (T7.3): {defl.basicRatioTable73.toFixed(1)}</div>
          <div className="rounded bg-slate-900 p-1.5">M_tens (T7.4): {defl.tensionModTable74.toFixed(2)}</div>
          <div className="rounded bg-slate-900 p-1.5">k_long (10/L): {defl.longSpanFactor.toFixed(2)}</div>
          <div className="rounded bg-slate-900 p-1.5">k_drop (0.9): {defl.flatSlabDropFactor.toFixed(2)}</div>
          <div className="rounded bg-slate-900 p-1.5">Service fs: {defl.serviceStressFsMPa.toFixed(0)} MPa</div>
          <div className="rounded bg-slate-900 p-1.5">
            Est δ: {defl.estDeflectionMm.toFixed(1)} / {defl.limitL250Mm.toFixed(1)}mm
          </div>
        </div>
      </div>

      {/* Crack Width vs Spacing Chart */}
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-amber-300">
            {isEn ? 'Crack Width wk vs Bar Spacing (Eq. 7.1)' : '設計裂縫寬度 wk 與鋼筋間距曲線 (Eq. 7.1)'}
          </span>
          <span
            className={`font-mono text-xs font-bold ${
              cr.status === 'PASS' ? 'text-emerald-300' : cr.status === 'WARN' ? 'text-amber-300' : 'text-red-400'
            }`}
          >
            wk = {cr.wkMm.toFixed(3)} / {cr.wkLimitMm.toFixed(2)} mm
          </span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[155px]">
          {/* wk limit horizontal line */}
          <line
            x1={padL}
            y1={yMap(cr.wkLimitMm)}
            x2={W - padR}
            y2={yMap(cr.wkLimitMm)}
            stroke="#EF4444"
            strokeDasharray="4 3"
          />
          <text x={W - padR - 2} y={yMap(cr.wkLimitMm) - 3} textAnchor="end" fontSize={8.5} fill="#FCA5A5" fontFamily="monospace">
            Limit {cr.wkLimitMm.toFixed(2)}mm
          </text>

          {/* HK Cl. 9.3.1.1(b) max spacing vertical limit */}
          {cr.maxAllowSpacingMainMm <= 350 && (
            <line
              x1={xMap(cr.maxAllowSpacingMainMm)}
              y1={padT}
              x2={xMap(cr.maxAllowSpacingMainMm)}
              y2={padT + ph}
              stroke="#F59E0B"
              strokeDasharray="3 3"
            />
          )}

          {/* Curve */}
          <polyline points={curvePts} fill="none" stroke="#38BDF8" strokeWidth={2} />

          {/* Current Design Operating Point */}
          <circle
            cx={xMap(curSpClamped)}
            cy={yMap(cr.wkMm)}
            r={4.5}
            fill={cr.directCrackOk ? '#10B981' : '#EF4444'}
            stroke="#FFF"
            strokeWidth={1.5}
          />

          {/* Axes */}
          <line x1={padL} y1={padT + ph} x2={W - padR} y2={padT + ph} stroke="#475569" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="#475569" />
          <text x={padL - 4} y={padT + 6} textAnchor="end" fontSize={8.5} fill="#94A3B8" fontFamily="monospace">
            {maxWk.toFixed(2)}
          </text>
          <text x={padL - 4} y={padT + ph} textAnchor="end" fontSize={8.5} fill="#94A3B8" fontFamily="monospace">
            0.00
          </text>
          <text x={padL} y={H - 6} fontSize={8.5} fill="#94A3B8" fontFamily="monospace">
            75mm
          </text>
          <text x={W / 2} y={H - 6} textAnchor="middle" fontSize={8.5} fill="#94A3B8" fontFamily="monospace">
            {isEn ? `Main Spacing (Max ${cr.maxAllowSpacingMainMm}mm)` : `主筋間距 (香港上限 ${cr.maxAllowSpacingMainMm}mm)`}
          </text>
          <text x={W - padR} y={H - 6} textAnchor="end" fontSize={8.5} fill="#94A3B8" fontFamily="monospace">
            350mm
          </text>
        </svg>
      </div>
    </div>
  );
}

// Subscribe only the live chart, not the tab panel, tables or workings.
function SyncedStripForceChart(props: Omit<ComponentProps<typeof StripForceChart>, 'hoverPos'> & { hoverPos?: number | null }) {
  const storeHover = useSlabStore((state) => state.hoverPosX);
  const setHover = useSlabStore((state) => state.setHoverPosX);
  return <StripForceChart {...props} hoverPos={props.hoverPos === undefined ? storeHover : props.hoverPos} onHover={props.onHover ?? setHover} />;
}

export function SlabAnalysisPanel({
  lang,
  inputs,
  result,
  hoverPosX,
  onHoverPosX,
}: SlabAnalysisPanelProps) {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<SlabTab>(
    inputs.slabType === 'flat-slab' ? 'punching' : 'forces'
  );

  if (result.shearRelianceHold || isSlabShearRelianceHeld(inputs)) return <SlabShearHoldNotice />;

  const tabs: { id: SlabTab; zh: string; en: string; icon: typeof Activity }[] = [
    { id: 'forces', zh: 'X/Y 內力圖 & 配筋表', en: 'X/Y BMD & Rebar', icon: Activity },
    { id: 'plan', zh: '板帶與荷載分配平面', en: 'Plan Strips & Loads', icon: Grid2x2 },
    { id: 'punching', zh: '沖切臨界周長 & 開孔', en: 'Punching & Opening', icon: Target },
    { id: 'sls', zh: 'SLS 撓度與裂縫曲線', en: 'SLS Defl. & Cracks', icon: Ruler },
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2.5">
      {/* Tab Bar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-800 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-sky-500/20 border-sky-500/60 text-sky-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {isEn ? t.en : t.zh}
            </button>
          );
        })}
      </div>

      {/* Tab 1: X/Y BMD & SFD + Strip Design Table */}
      {tab === 'forces' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <SyncedStripForceChart
              title={isEn ? 'X-Strip Bending Moment BMD (Tension Down)' : 'X 向板帶彎矩圖 BMD（受拉向下）'}
              stations={result.stationsX}
              spanM={inputs.lxM}
              mode="M"
              hoverPos={hoverPosX}
              onHover={onHoverPosX}
              summaryMeta={`Gov ${result.maxMomentKNmPerM.toFixed(2)} · As,prov ${result.governingStrip.AsProvMm2PerM.toFixed(0)} mm²/m`}
            />
            <SyncedStripForceChart
              title={isEn ? 'X-Strip Shear Force SFD (kN/m)' : 'X 向板帶剪力圖 SFD（kN/m）'}
              stations={result.stationsX}
              spanM={inputs.lxM}
              mode="V"
              hoverPos={hoverPosX}
              onHover={onHoverPosX}
              summaryMeta={`v/vc = ${result.slabShearStressMPa.toFixed(2)}/${result.slabVcMPa.toFixed(2)} MPa (${result.slabShearStatus})`}
            />
          </div>

          {/* All Design Strips Summary Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
            <table className="w-full text-[11px] font-mono">
              <thead className="bg-slate-900 text-slate-400 text-[10px]">
                <tr>
                  <th className="p-1.5 text-left">{isEn ? 'Design Strip' : '控制板帶'}</th>
                  <th className="p-1.5 text-right">M (kNm/m)</th>
                  <th className="p-1.5 text-right">K / K′</th>
                  <th className="p-1.5 text-right">As,req</th>
                  <th className="p-1.5 text-right">As,prov</th>
                  <th className="p-1.5 text-left">{isEn ? 'Rebar' : '實配鋼筋'}</th>
                  <th className="p-1.5 text-center">{isEn ? 'Status' : '校核'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {result.strips.map((s) => (
                  <tr key={s.id}>
                    <td className="p-1.5 text-slate-200 font-sans">
                      {isEn ? s.labelEn : s.label}
                    </td>
                    <td className="p-1.5 text-right text-rose-300">{s.momentKNmPerM.toFixed(2)}</td>
                    <td className="p-1.5 text-right text-slate-300">
                      {s.K.toFixed(3)}/{s.Kprime.toFixed(3)}
                    </td>
                    <td className="p-1.5 text-right text-amber-300">
                      {Math.max(s.AsReqMm2PerM, s.AsMinMm2PerM).toFixed(0)}
                    </td>
                    <td className="p-1.5 text-right text-sky-300">{s.AsProvMm2PerM.toFixed(0)}</td>
                    <td className="p-1.5 text-slate-200">{s.barLabel}</td>
                    <td className="p-1.5 text-center">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          s.status === 'PASS'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : s.status === 'WARN'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.solidSlabShear?.edges && result.solidSlabShear.edges.length > 0 && (
            <div data-testid="two-way-edge-shear-summary" className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
              <div className="bg-slate-900/90 px-2 py-1 text-[10px] font-bold text-sky-300 border-b border-slate-800">
                雙向實心板逐邊線抗剪檢核 / Two-Way Solid Slab Per-Edge Linear Shear (Table 6.7 · Table 6.3 · Table 6.8)
              </div>
              <table className="w-full text-[11px] font-mono">
                <thead className="bg-slate-900/60 text-slate-400 text-[10px]">
                  <tr>
                    <th className="p-1.5 text-left">檢核邊 Edge</th>
                    <th className="p-1.5 text-right">βv</th>
                    <th className="p-1.5 text-right">V (kN/m)</th>
                    <th className="p-1.5 text-right">d (mm)</th>
                    <th className="p-1.5 text-left">實配受拉筋</th>
                    <th className="p-1.5 text-right">v / vc (MPa)</th>
                    <th className="p-1.5 text-center">校核</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {result.solidSlabShear.edges.map((e) => {
                    const isGov = e.edgeId === result.solidSlabShear?.governingEdgeId;
                    return (
                      <tr key={e.edgeId} data-edge-id={e.edgeId} className={isGov ? 'bg-sky-950/30' : ''}>
                        <td className="p-1.5 text-slate-200 font-sans">
                          {isGov ? '★ ' : ''}
                          {e.label} ({e.edgeId})
                        </td>
                        <td className="p-1.5 text-right text-slate-300">{e.betaV.toFixed(3)}</td>
                        <td className="p-1.5 text-right text-amber-300">{e.shearKNPerM.toFixed(2)}</td>
                        <td className="p-1.5 text-right text-slate-300">{e.dMm.toFixed(1)}</td>
                        <td className="p-1.5 text-sky-300">{e.barLabel} ({e.AsEffectiveMm2PerM.toFixed(0)})</td>
                        <td className="p-1.5 text-right text-slate-200">{e.vMPa.toFixed(3)} / {e.vcMPa.toFixed(3)}</td>
                        <td className="p-1.5 text-center">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              e.status === 'PASS'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : e.status === 'WARN'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                          >
                            {e.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'plan' && <SlabPlanMap lang={lang} inputs={inputs} result={result} />}
      {tab === 'punching' && <PunchingPlanPanel lang={lang} inputs={inputs} result={result} />}
      {tab === 'sls' && <SlsDeflectionCrackPanel lang={lang} result={result} />}
    </div>
  );
}
