import { Component, useMemo, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import { ExtrudeGeometry, Shape } from 'three';
import type { PileCapInputs, PileCapResult } from '../engine/pileCapSolver';

class CanvasErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function PileCap3DScene({ inputs, result }: { inputs: PileCapInputs; result: PileCapResult }) {
  const hM = inputs.thicknessMm / 1000;
  const cxM = inputs.colCxMm / 1000;
  const cyM = inputs.colCyMm / 1000;
  const colHM = Math.max(0.85, hM * 1.15);
  const pileRadiusM = inputs.pileDiaMm / 2000;
  const pileLenM = Math.max(1.2, hM * 1.6);
  const embedM = Math.min(hM * 0.35, Math.max(0.05, inputs.pileEmbedmentMm / 1000));
  const dM = Number.isFinite(result.geometry.dDesignMm) ? result.geometry.dDesignMm / 1000 : hM * 0.85;
  const yTieM = -hM / 2 + inputs.coverMm / 1000 + inputs.barDiaXMm / 2000;
  const yTopNodeM = hM / 2 - 0.08;

  // Build exact extruded RC pile cap geometry from polygonMm (XZ plane, extruded along +Y)
  const capGeom = useMemo(() => {
    const shape = new Shape();
    const pts = result.geometry.polygonMm;
    if (pts.length >= 3) {
      shape.moveTo(pts[0][0] / 1000, -pts[0][1] / 1000);
      for (let i = 1; i < pts.length; i++) {
        shape.lineTo(pts[i][0] / 1000, -pts[i][1] / 1000);
      }
      shape.closePath();
    }
    const g = new ExtrudeGeometry(shape, { depth: hM, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -hM / 2, 0);
    return g;
  }, [result.geometry.polygonMm, hM]);

  // Tie segments connecting piles
  const tieLines: [[number, number, number], [number, number, number]][] = [];
  const pList = result.loads.piles;
  if (inputs.pileCount === 2 && pList.length === 2) {
    tieLines.push([
      [pList[0].xMm / 1000, yTieM, -pList[0].yMm / 1000],
      [pList[1].xMm / 1000, yTieM, -pList[1].yMm / 1000],
    ]);
  } else if (inputs.pileCount === 3 && pList.length === 3) {
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      tieLines.push([
        [pList[a].xMm / 1000, yTieM, -pList[a].yMm / 1000],
        [pList[b].xMm / 1000, yTieM, -pList[b].yMm / 1000],
      ]);
    }
  } else if (inputs.pileCount === 4 && pList.length === 4) {
    for (const [a, b] of [[0, 1], [2, 3], [0, 2], [1, 3]]) {
      tieLines.push([
        [pList[a].xMm / 1000, yTieM, -pList[a].yMm / 1000],
        [pList[b].xMm / 1000, yTieM, -pList[b].yMm / 1000],
      ]);
    }
  }

  const hxPunch = cxM / 2 + 1.5 * dM;
  const hyPunch = cyM / 2 + 1.5 * dM;
  const maxDim = Math.max(result.geometry.capLxMm, result.geometry.capLyMm) / 1000;

  return (
    <>
      <ambientLight intensity={0.78} />
      <directionalLight position={[4, 7, 5]} intensity={1.1} />
      <directionalLight position={[-4, 3, -4]} intensity={0.45} />

      {/* Translucent RC Pile Cap */}
      <mesh geometry={capGeom}>
        <meshStandardMaterial
          color={result.loads.tensionPileDetected ? '#7f1d1d' : '#334155'}
          transparent
          opacity={0.42}
          roughness={0.55}
        />
      </mesh>

      {/* Supported Column Pedestal */}
      <mesh position={[0, hM / 2 + colHM / 2, 0]}>
        <boxGeometry args={[cxM, colHM, cyM]} />
        <meshStandardMaterial color="#64748b" transparent opacity={0.85} roughness={0.5} />
      </mesh>

      {/* Piles (color-coded by SLS utilization / tension) */}
      {pList.map((pile) => {
        const px = pile.xMm / 1000;
        const pz = -pile.yMm / 1000;
        const color =
          pile.slsKN < 0 || pile.ulsKN < 0
            ? '#ef4444'
            : pile.slsUtil > 1.0
            ? '#f97316'
            : pile.slsUtil > 0.9
            ? '#eab308'
            : '#0ea5e9';
        return (
          <group key={pile.id}>
            <mesh position={[px, -hM / 2 - pileLenM / 2 + embedM, pz]}>
              <cylinderGeometry args={[pileRadiusM, pileRadiusM, pileLenM, 24]} />
              <meshStandardMaterial color={color} transparent opacity={0.82} roughness={0.45} />
            </mesh>
            {/* 3D Compression Strut from column top node to pile head */}
            {result.valid && (
              <Line
                points={[
                  [0, yTopNodeM, 0],
                  [px, yTieM, pz],
                ]}
                color="#f59e0b"
                lineWidth={2.5}
              />
            )}
          </group>
        );
      })}

      {/* Bottom Tension Tie Steel */}
      {tieLines.map((seg, idx) => (
        <Line key={`tie-${idx}`} points={seg} color="#ef4444" lineWidth={3} />
      ))}

      {/* 1.5d Punching Perimeter when L/phi > 3 */}
      {result.valid && result.shear.punchingRequired && (
        <Line
          points={[
            [-hxPunch, hM / 2 + 0.015, -hyPunch],
            [hxPunch, hM / 2 + 0.015, -hyPunch],
            [hxPunch, hM / 2 + 0.015, hyPunch],
            [-hxPunch, hM / 2 + 0.015, hyPunch],
            [-hxPunch, hM / 2 + 0.015, -hyPunch],
          ]}
          color={result.verdicts.punchingShear === 'FAIL' ? '#ef4444' : '#10b981'}
          lineWidth={2.5}
        />
      )}

      <gridHelper args={[Math.max(2.5, maxDim * 2.2), 16, '#1e293b', '#0f172a']} position={[0, -hM / 2 - pileLenM + embedM, 0]} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
    </>
  );
}

export function PileCapViewport3D({ inputs, result }: { inputs: PileCapInputs; result: PileCapResult }) {
  const maxDim = Math.max(result.geometry.capLxMm, result.geometry.capLyMm, 1800) / 1000;
  return (
    <div className="relative h-full w-full rounded-xl border border-slate-800 bg-slate-950 overflow-hidden" data-testid="pile-cap-viewport-3d">
      <CanvasErrorBoundary fallback={<PileCapPlanAndTrussSVG inputs={inputs} result={result} />}>
        <Canvas camera={{ position: [maxDim * 1.15, maxDim * 0.95, maxDim * 1.35], fov: 40 }}>
          <PileCap3DScene inputs={inputs} result={result} />
        </Canvas>
      </CanvasErrorBoundary>
      <div className="pointer-events-none absolute top-2 left-2 rounded bg-slate-950/85 border border-slate-800 px-2 py-1 text-[10px] text-slate-300 font-mono">
        3D {inputs.pileCount}-Pile Cap ({(result.geometry.capLxMm / 1000).toFixed(2)}×{(result.geometry.capLyMm / 1000).toFixed(2)}m × {inputs.thicknessMm}mm) · 橙=斜壓桿 Strut / 紅=底拉力筋 Tie / 藍=基樁 Pile
      </div>
    </div>
  );
}

/**
 * 2D Synchronized Plan (Pile Reactions, 0.2φ Shear Cut, 1.5d Punching) + Truss Analogy Elevation SVG.
 */
export function PileCapPlanAndTrussSVG({
  inputs,
  result,
  forPrint = false,
}: {
  inputs: PileCapInputs;
  result: PileCapResult;
  forPrint?: boolean;
}) {
  const W = 640;
  const H = 278;
  const bg = forPrint ? '#ffffff' : '#020617';
  const strokeMain = forPrint ? '#0f172a' : '#94a3b8';
  const capFill = forPrint ? '#f8fafc' : '#0f172a';
  const textMain = forPrint ? '#0f172a' : '#e2e8f0';
  const textMuted = forPrint ? '#475569' : '#94a3b8';
  const colFill = forPrint ? '#cbd5e1' : '#334155';

  // Left panel: Plan view centred at (165, 142)
  const planCx = 165;
  const planCy = 144;
  const maxSpan = Math.max(result.geometry.capLxMm, result.geometry.capLyMm, 1200);
  const scaleP = 200 / maxSpan;
  const toPx = (xMm: number) => planCx + xMm * scaleP;
  const toPy = (yMm: number) => planCy - yMm * scaleP;

  const polyStr = result.geometry.polygonMm
    .map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`)
    .join(' ');

  const colW = inputs.colCxMm * scaleP;
  const colH = inputs.colCyMm * scaleP;
  const pileR = (inputs.pileDiaMm / 2) * scaleP;

  // Critical 0.2φ shear cut line on +X (2/4-pile) or +Y (3-pile)
  const hasShearLine = result.valid && Number.isFinite(result.shear.avXMm) && result.shear.avXMm > 0;
  const shearXMm = inputs.colCxMm / 2 + result.shear.avXMm;
  const shearYMm = inputs.colCyMm / 2 + result.shear.avXMm;

  // 1.5d punching box
  const dMm = Number.isFinite(result.geometry.dDesignMm) ? result.geometry.dDesignMm : inputs.thicknessMm * 0.85;
  const punchW = (inputs.colCxMm + 3 * dMm) * scaleP;
  const punchH = (inputs.colCyMm + 3 * dMm) * scaleP;

  // Right panel: Truss Analogy elevation centred around x=480
  const elCx = 485;
  const capTopY = 84;
  const capBotY = 178;
  const capDrawW = 220;
  const capX0 = elCx - capDrawW / 2;
  const pileLeftX = elCx - 72;
  const pileRightX = elCx + 72;
  const tieY = capBotY - 16;
  const topNodeY = capTopY + 14;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block rounded-lg border border-slate-800 print:border-slate-400"
      style={{ background: bg }}
      data-testid="pile-cap-plan-truss-svg"
      role="img"
      aria-label="Pile cap plan view and truss analogy elevation"
    >
      {/* Divider */}
      <line x1={330} y1={14} x2={330} y2={H - 14} stroke={forPrint ? '#cbd5e1' : '#1e293b'} strokeDasharray="4 4" />

      {/* LEFT PANEL: PLAN VIEW */}
      <text x={14} y={20} fill={textMain} fontSize={11} fontWeight="bold">
        平面圖 Plan View · {inputs.pileCount}-Pile (L/φ = {result.geometry.maxSpacingRatio.toFixed(2)})
      </text>
      <text x={14} y={33} fill={textMuted} fontSize={9.5} fontFamily="monospace">
        Cap {(result.geometry.capLxMm / 1000).toFixed(2)}×{(result.geometry.capLyMm / 1000).toFixed(2)} m · φ{inputs.pileDiaMm} · h={inputs.thicknessMm} mm
      </text>

      {/* Cap polygon */}
      <polygon points={polyStr} fill={capFill} stroke={strokeMain} strokeWidth={1.8} />

      {/* 1.5d Punching perimeter when L/φ > 3 */}
      {result.valid && result.shear.punchingRequired && (
        <rect
          x={planCx - punchW / 2}
          y={planCy - punchH / 2}
          width={punchW}
          height={punchH}
          fill="none"
          stroke={result.verdicts.punchingShear === 'FAIL' ? '#dc2626' : '#10b981'}
          strokeWidth={1.6}
          strokeDasharray="5 3"
        />
      )}

      {/* Critical 0.2φ shear cut line */}
      {hasShearLine &&
        (inputs.pileCount === 3 ? (
          <line
            x1={planCx - 92}
            x2={planCx + 92}
            y1={toPy(shearYMm)}
            y2={toPy(shearYMm)}
            stroke="#f59e0b"
            strokeWidth={1.8}
            strokeDasharray="5 3"
          />
        ) : (
          <line
            x1={toPx(shearXMm)}
            x2={toPx(shearXMm)}
            y1={toPy(result.geometry.capLyMm / 2) - 4}
            y2={toPy(-result.geometry.capLyMm / 2) + 4}
            stroke="#f59e0b"
            strokeWidth={1.8}
            strokeDasharray="5 3"
          />
        ))}

      {/* Piles */}
      {result.loads.piles.map((p) => {
        const px = toPx(p.xMm);
        const py = toPy(p.yMm);
        const tension = p.slsKN < 0 || p.ulsKN < 0;
        const overloaded = p.slsUtil > 1.0;
        const fill = tension
          ? 'rgba(239,68,68,0.28)'
          : overloaded
          ? 'rgba(249,115,22,0.25)'
          : 'rgba(14,165,233,0.18)';
        const stroke = tension ? '#ef4444' : overloaded ? '#f97316' : '#0284c7';
        return (
          <g key={p.id}>
            <circle cx={px} cy={py} r={Math.max(10, pileR)} fill={fill} stroke={stroke} strokeWidth={1.8} />
            <text x={px} y={py - 2} textAnchor="middle" fill={textMain} fontSize={8.5} fontWeight="bold" fontFamily="monospace">
              {p.id}
            </text>
            <text x={px} y={py + 8} textAnchor="middle" fill={tension ? '#ef4444' : textMuted} fontSize={7.8} fontFamily="monospace">
              {p.slsKN.toFixed(0)}kN
            </text>
          </g>
        );
      })}

      {/* Column footprint */}
      <rect
        x={planCx - colW / 2}
        y={planCy - colH / 2}
        width={colW}
        height={colH}
        fill={colFill}
        stroke={textMain}
        strokeWidth={1.4}
      />
      <text x={planCx} y={planCy + 3} textAnchor="middle" fill={textMain} fontSize={8} fontFamily="monospace">
        COL
      </text>

      {/* Plan legend */}
      <text x={14} y={H - 12} fill={textMuted} fontSize={8.8} fontFamily="monospace">
        {hasShearLine ? `--- 0.2φ Cut (av=${result.shear.avXMm.toFixed(0)}mm)` : '--- Blocked'}
        {result.shear.punchingRequired ? ' · --- 1.5d Punching' : ' · L/φ≤3 Punching Exempt'}
      </text>

      {/* RIGHT PANEL: TRUSS ANALOGY ELEVATION */}
      <text x={344} y={20} fill={textMain} fontSize={11} fontWeight="bold">
        桁架類比立面 Truss Analogy (Cl. 6.7.3.2)
      </text>
      <text x={344} y={33} fill={textMuted} fontSize={9.5} fontFamily="monospace">
        d = {Number.isFinite(result.geometry.dDesignMm) ? result.geometry.dDesignMm.toFixed(0) : '—'} mm · θ ={' '}
        {Number.isFinite(result.truss.strutAngleDeg) ? `${result.truss.strutAngleDeg.toFixed(1)}°` : '—'}
      </text>

      {/* Column load arrow */}
      <line x1={elCx} y1={42} x2={elCx} y2={62} stroke="#ef4444" strokeWidth={2} />
      <polygon points={`${elCx - 4},57 ${elCx + 4},57 ${elCx},64`} fill="#ef4444" />
      <text x={elCx + 8} y={54} fill="#ef4444" fontSize={9.5} fontFamily="monospace" fontWeight="bold">
        Fu = {result.loads.nUlsColKN.toFixed(0)} kN
      </text>

      {/* Column stub */}
      <rect x={elCx - 22} y={64} width={44} height={20} fill={colFill} stroke={strokeMain} strokeWidth={1.3} />

      {/* Pile cap outline */}
      <rect x={capX0} y={capTopY} width={capDrawW} height={capBotY - capTopY} fill={capFill} stroke={strokeMain} strokeWidth={1.8} />

      {/* Piles below */}
      {[pileLeftX, pileRightX].map((px, i) => (
        <g key={`el-pile-${i}`}>
          <rect x={px - 18} y={capBotY - 8} width={36} height={52} fill="rgba(14,165,233,0.16)" stroke="#0284c7" strokeWidth={1.4} />
          <line x1={px} y1={capBotY + 56} x2={px} y2={capBotY + 42} stroke="#0284c7" strokeWidth={1.8} />
          <polygon points={`${px - 4},${capBotY + 46} ${px + 4},${capBotY + 46} ${px},${capBotY + 39}`} fill="#0284c7" />
        </g>
      ))}

      {/* Compression struts C */}
      <line x1={elCx} y1={topNodeY} x2={pileLeftX} y2={tieY} stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="6 3" />
      <line x1={elCx} y1={topNodeY} x2={pileRightX} y2={tieY} stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="6 3" />
      <text x={elCx - 44} y={(topNodeY + tieY) / 2 - 4} fill="#d97706" fontSize={9.5} fontWeight="bold" fontFamily="monospace">
        C
      </text>
      <text x={elCx + 38} y={(topNodeY + tieY) / 2 - 4} fill="#d97706" fontSize={9.5} fontWeight="bold" fontFamily="monospace">
        C
      </text>

      {/* Tension bottom tie T with end bend-up hooks */}
      <polyline
        points={`${capX0 + 10},${capTopY + 18} ${capX0 + 10},${tieY} ${capX0 + capDrawW - 10},${tieY} ${capX0 + capDrawW - 10},${capTopY + 18}`}
        fill="none"
        stroke="#ef4444"
        strokeWidth={2.6}
      />
      <text x={elCx} y={tieY - 5} textAnchor="middle" fill="#ef4444" fontSize={9.5} fontWeight="bold" fontFamily="monospace">
        {result.valid ? `T = ${result.truss.tensionPerChordXKN.toFixed(1)} kN/chord` : 'T (BLOCKED)'}
      </text>

      {/* Dimension d */}
      <line x1={capX0 + capDrawW + 10} y1={capTopY} x2={capX0 + capDrawW + 10} y2={tieY} stroke={textMuted} strokeWidth={1} />
      <text x={capX0 + capDrawW + 15} y={(capTopY + tieY) / 2 + 3} fill={textMuted} fontSize={9} fontFamily="monospace">
        d
      </text>

      {/* Bottom truss summary */}
      <text x={344} y={H - 12} fill={textMuted} fontSize={8.8} fontFamily="monospace">
        {result.valid
          ? `As,req=${result.truss.asReqXMm2.toFixed(0)} / eff=${result.truss.asEffXMm2.toFixed(0)} mm² · L_anc=${result.truss.anchorageLengthMm}mm`
          : 'Fix blocked inputs to view truss solution'}
      </text>
    </svg>
  );
}
