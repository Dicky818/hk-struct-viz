import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  ColumnAnalysisResult,
  ColumnDiagramTab,
  ColumnInputs,
  InteractionPoint,
  Language,
} from '../types/structural';

interface InteractionDiagramPanelProps {
  lang: Language;
  inputs: ColumnInputs;
  result: ColumnAnalysisResult;
  activeTab: ColumnDiagramTab;
  onChangeTab: (tab: ColumnDiagramTab) => void;
  onSelectLoadCase: (id: string) => void;
}

// ============================================================
// TAB 1: 2D N-M INTERACTION DIAGRAM (N-Mx / N-My / Oblique N-Mtheta)
// ============================================================

function NMDiagram2D({
  lang,
  result,
  onSelectLoadCase,
}: {
  lang: Language;
  result: ColumnAnalysisResult;
  onSelectLoadCase: (id: string) => void;
}) {
  const [plane, setPlane] = useState<'mx' | 'my' | 'oblique'>('mx');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const curve: InteractionPoint[] =
    plane === 'mx'
      ? result.curveNMx
      : plane === 'my'
      ? result.curveNMy
      : result.curveNMOblique;

  const getM = (p: InteractionPoint) =>
    plane === 'mx' ? Math.abs(p.Mx_kNm) : plane === 'my' ? Math.abs(p.My_kNm) : p.Mres_kNm;

  const W = 540;
  const H = 265;
  const padL = 58;
  const padR = 22;
  const padT = 18;
  const padB = 34;

  const maxM = Math.max(
    50,
    ...curve.map(getM),
    ...result.caseResults
      .filter((c) => c.enabled)
      .map((c) => (plane === 'mx' ? Math.abs(c.Mdx_kNm) : plane === 'my' ? Math.abs(c.Mdy_kNm) : c.Mres_kNm))
  ) * 1.15;

  const maxN = Math.max(
    result.Nuz_kN,
    ...result.caseResults.filter((c) => c.enabled).map((c) => c.N_kN)
  ) * 1.08;
  const minN = Math.min(
    result.Nt_kN,
    0,
    ...result.caseResults.filter((c) => c.enabled).map((c) => c.N_kN)
  ) * 1.12;

  const xScale = (m: number) => padL + (m / Math.max(maxM, 1)) * (W - padL - padR);
  const yScale = (n: number) => padT + ((maxN - n) / Math.max(maxN - minN, 1)) * (H - padT - padB);

  const pathD = curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(getM(p)).toFixed(1)} ${yScale(p.N_kN).toFixed(1)}`)
    .join(' ');
  const areaD = `${pathD} L ${xScale(0).toFixed(1)} ${yScale(curve[curve.length - 1].N_kN).toFixed(1)} L ${xScale(0).toFixed(1)} ${yScale(curve[0].N_kN).toFixed(1)} Z`;

  const hoverPt = hoverIdx !== null ? curve[hoverIdx] : null;
  const activeId = result.activeCaseResult.caseId;
  const govId = result.governingCaseResult.caseId;

  const axisLabel =
    plane === 'mx'
      ? 'Design Moment |Mx| (kNm)'
      : plane === 'my'
      ? 'Design Moment |My| (kNm)'
      : `Resultant M_res; fixed compression normal α=${(result.activeCaseResult.compressionAxisAngleRad * 180 / Math.PI).toFixed(0)}° (kNm)`;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1">
          {([
            ['mx', 'N–Mx'],
            ['my', 'N–My'],
            ['oblique', lang === 'en' ? 'Oblique N–Mθ' : '斜向剖面 N–Mθ'],
          ] as const).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPlane(id)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border transition-colors ${
                plane === id
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <div className="text-[11px] font-mono text-slate-400">
          {hoverPt ? (
            <span className="text-sky-300">
              N={hoverPt.N_kN.toFixed(0)} kN · M={getM(hoverPt).toFixed(1)} kNm · x/h=
              {hoverPt.xOverH > 10 ? '∞' : hoverPt.xOverH.toFixed(2)} · εs=
              {(hoverPt.epsSteelMin * 1000).toFixed(2)}‰
            </span>
          ) : (
            <span>
              Nuz(Eq.6.50)={result.Nuz_kN.toFixed(0)} kN · Mpeak(sampled)=
              {(plane === 'my' ? result.MbalY_kNm : result.MbalX_kNm).toFixed(0)} kNm
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto rounded-lg bg-slate-950/80 border border-slate-800 select-none"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const mx = ((e.clientX - rect.left) / rect.width) * W;
          const my = ((e.clientY - rect.top) / rect.height) * H;
          let best = 0;
          let bestD = Infinity;
          for (let i = 0; i < curve.length; i++) {
            const d = Math.hypot(xScale(getM(curve[i])) - mx, yScale(curve[i].N_kN) - my);
            if (d < bestD) {
              bestD = d;
              best = i;
            }
          }
          setHoverIdx(bestD < 36 ? best : null);
        }}
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const nVal = minN + f * (maxN - minN);
          const y = yScale(nVal);
          return (
            <g key={`gy-${f}`}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#1e293b" strokeWidth="1" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                {nVal.toFixed(0)}
              </text>
            </g>
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const mVal = f * maxM;
          const x = xScale(mVal);
          return (
            <g key={`gx-${f}`}>
              <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="#1e293b" strokeWidth="1" />
              <text x={x} y={H - padB + 12} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                {mVal.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* N = 0 horizontal axis */}
        <line
          x1={padL}
          y1={yScale(0)}
          x2={W - padR}
          y2={yScale(0)}
          stroke="#475569"
          strokeWidth="1.2"
        />

        {/* HKCP-2020 Eq. 6.55 & Eq. 6.56 axial cap reference lines */}
        <line
          x1={padL}
          y1={yScale(result.NmaxShort_kN)}
          x2={W - padR}
          y2={yScale(result.NmaxShort_kN)}
          stroke="#f59e0b"
          strokeWidth="1"
          strokeDasharray="4 3"
          opacity={0.7}
        />
        <text x={W - padR - 4} y={yScale(result.NmaxShort_kN) - 3} textAnchor="end" fill="#f59e0b" fontSize="8.5" fontFamily="monospace">
          Eq.6.55 ({result.NmaxShort_kN.toFixed(0)})
        </text>
        <line
          x1={padL}
          y1={yScale(result.NmaxSym_kN)}
          x2={W - padR}
          y2={yScale(result.NmaxSym_kN)}
          stroke="#a855f7"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity={0.7}
        />
        <text x={W - padR - 4} y={yScale(result.NmaxSym_kN) + 9} textAnchor="end" fill="#c084fc" fontSize="8.5" fontFamily="monospace">
          Eq.6.56 ({result.NmaxSym_kN.toFixed(0)})
        </text>

        {/* Safe Interaction Envelope Area & Curve */}
        <path d={areaD} fill="rgba(14, 165, 233, 0.14)" />
        <path d={pathD} fill="none" stroke="#38bdf8" strokeWidth="2.4" />

        {/* Hover Point */}
        {hoverPt && (
          <circle
            cx={xScale(getM(hoverPt))}
            cy={yScale(hoverPt.N_kN)}
            r="4.5"
            fill="#f8fafc"
            stroke="#0284c7"
            strokeWidth="2"
          />
        )}

        {/* All Enabled Multi-Load-Case Points */}
        {result.caseResults
          .filter((c) => c.enabled)
          .map((c) => {
            const mVal =
              plane === 'mx'
                ? Math.abs(c.Mdx_kNm)
                : plane === 'my'
                ? Math.abs(c.Mdy_kNm)
                : c.Mres_kNm;
            const cx = xScale(mVal);
            const cy = yScale(c.N_kN);
            const isAct = c.caseId === activeId;
            const isGov = c.caseId === govId;
            const color =
              c.status === 'FAIL' ? '#ef4444' : c.status === 'WARN' ? '#f59e0b' : '#10b981';
            return (
              <g
                key={c.caseId}
                onClick={() => onSelectLoadCase(c.caseId)}
                className="cursor-pointer"
              >
                {isAct && (
                  <circle cx={cx} cy={cy} r="9" fill="none" stroke="#f43f5e" strokeWidth="1.6" />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isAct ? 5.2 : 4}
                  fill={color}
                  stroke="#020617"
                  strokeWidth="1.2"
                />
                <text
                  x={cx + 7}
                  y={cy - 4}
                  fill={isAct ? '#fda4af' : '#cbd5e1'}
                  fontSize="9"
                  fontWeight={isAct ? 'bold' : 'normal'}
                  fontFamily="monospace"
                >
                  {c.caseName.split(' ')[0]}
                  {isGov ? '★' : ''}
                </text>
              </g>
            );
          })}

        {/* Axis Titles */}
        <text x={(padL + W - padR) / 2} y={H - 5} textAnchor="middle" fill="#94a3b8" fontSize="10">
          {axisLabel}
        </text>
        <text
          x={14}
          y={(padT + H - padB) / 2}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          transform={`rotate(-90 14 ${(padT + H - padB) / 2})`}
        >
          Axial N (kN)
        </text>
      </svg>
    </div>
  );
}

// ============================================================
// TAB 2: CONSTANT-N Mx-My BIAXIAL CONTOUR (EXACT vs TABLE 6.14)
// ============================================================

function BiaxialContourSlice({
  lang,
  inputs,
  result,
}: {
  lang: Language;
  inputs: ColumnInputs;
  result: ColumnAnalysisResult;
}) {
  const ac = result.activeCaseResult;
  const W = 540;
  const H = 270;
  const cx0 = W / 2;
  const cy0 = H / 2;

  const maxAbs = Math.max(
    40,
    ...result.biaxialSliceExact.map((p) => Math.max(Math.abs(p.Mx_kNm), Math.abs(p.My_kNm))),
    ...result.biaxialSliceCode.map((p) => Math.max(Math.abs(p.Mx_kNm), Math.abs(p.My_kNm))),
    Math.abs(ac.Mdx_kNm),
    Math.abs(ac.Mdy_kNm)
  ) * 1.18;

  const radPx = Math.min(W, H) * 0.41;
  const toX = (mx: number) => cx0 + (mx / maxAbs) * radPx;
  const toY = (my: number) => cy0 - (my / maxAbs) * radPx;

  const exactPath =
    result.biaxialSliceExact.length > 2
      ? result.biaxialSliceExact
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.Mx_kNm).toFixed(1)} ${toY(p.My_kNm).toFixed(1)}`)
          .join(' ') + ' Z'
      : '';

  const codePath =
    result.biaxialSliceCode.length > 2
      ? result.biaxialSliceCode
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.Mx_kNm).toFixed(1)} ${toY(p.My_kNm).toFixed(1)}`)
          .join(' ') + ' Z'
      : '';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3 font-mono">
          <span className="text-sky-300">
            ━ {lang === 'en' ? 'Numerical Block-model DCR' : '數值應力塊模型 DCR'}: {(ac.dcrExact * 100).toFixed(1)}%
          </span>
          {inputs.shape === 'rectangular' && (
            <span className="text-amber-300">
              ╌ {lang === 'en' ? 'BD Table 6.14 DCR' : '屋宇署 Table 6.14 簡化法'}:{' '}
              {(ac.dcrSimplified * 100).toFixed(1)}% (β={ac.betaBiaxial.toFixed(2)})
            </span>
          )}
        </div>
        <span className="font-mono text-slate-400">
          Slice @ N = {ac.N_kN.toFixed(0)} kN ({ac.caseName.split(' ')[0]})
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-slate-950/80 border border-slate-800">
        {/* Concentric reference rings */}
        {[0.5, 1.0].map((f) => (
          <circle
            key={f}
            cx={cx0}
            cy={cy0}
            r={radPx * f}
            fill="none"
            stroke="#1e293b"
            strokeWidth="1"
          />
        ))}
        {/* Axes */}
        <line x1={cx0 - radPx - 14} y1={cy0} x2={cx0 + radPx + 14} y2={cy0} stroke="#475569" strokeWidth="1" />
        <line x1={cx0} y1={cy0 - radPx - 12} x2={cx0} y2={cy0 + radPx + 12} stroke="#475569" strokeWidth="1" />

        {/* Exact Biaxial Contour */}
        {exactPath && (
          <path d={exactPath} fill="rgba(56, 189, 248, 0.16)" stroke="#38bdf8" strokeWidth="2.4" />
        )}

        {/* HKCP-2020 Simplified Table 6.14 Polygon */}
        {inputs.shape === 'rectangular' && codePath && (
          <path
            d={codePath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.8"
            strokeDasharray="6 3"
          />
        )}

        {/* Capacity Point Ray & Demand Vector */}
        <line
          x1={cx0}
          y1={cy0}
          x2={toX(ac.MuxCapAtN_kNm)}
          y2={toY(ac.MuyCapAtN_kNm)}
          stroke="#64748b"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <line
          x1={cx0}
          y1={cy0}
          x2={toX(ac.Mdx_kNm)}
          y2={toY(ac.Mdy_kNm)}
          stroke={ac.dcrExact > 1 ? '#ef4444' : '#10b981'}
          strokeWidth="2.4"
        />

        {/* Capacity Point Marker */}
        {ac.MresCapAtN_kNm > 0 && (
          <circle
            cx={toX(ac.MuxCapAtN_kNm)}
            cy={toY(ac.MuyCapAtN_kNm)}
            r="4"
            fill="#38bdf8"
            stroke="#020617"
            strokeWidth="1"
          />
        )}

        {/* Demand Point Marker */}
        <circle
          cx={toX(ac.Mdx_kNm)}
          cy={toY(ac.Mdy_kNm)}
          r="5.5"
          fill={ac.dcrExact > 1 ? '#ef4444' : '#10b981'}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        <text
          x={toX(ac.Mdx_kNm) + 8}
          y={toY(ac.Mdy_kNm) - 6}
          fill="#f8fafc"
          fontSize="9.5"
          fontFamily="monospace"
          fontWeight="bold"
        >
          ({ac.Mdx_kNm.toFixed(0)}, {ac.Mdy_kNm.toFixed(0)})
        </text>

        {/* Axis labels */}
        <text x={cx0 + radPx + 18} y={cy0 + 3} fill="#94a3b8" fontSize="10" fontFamily="monospace">
          +Mx
        </text>
        <text x={cx0 - radPx - 18} y={cy0 + 3} textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="monospace">
          -Mx
        </text>
        <text x={cx0} y={14} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">
          +My (kNm)
        </text>
        <text x={cx0} y={H - 5} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">
          -My (kNm)
        </text>
      </svg>
    </div>
  );
}

// ============================================================
// TAB 3: INTERACTIVE 3D N-Mx-My FAILURE SURFACE (THREE.JS)
// ============================================================

function FailureSurface3D({
  lang,
  result,
}: {
  lang: Language;
  result: ColumnAnalysisResult;
}) {
  const { meshGeom, meridianLines, activeRingPts, caseSpheres, nMin, nMax, maxM } = useMemo(() => {
    const rings = result.surface3D.rings;
    const nRings = rings.length;
    const nAng = rings[0]?.length ?? 0;

    let minN = Infinity;
    let maxN = -Infinity;
    let mMax = 50;
    for (const r of rings) {
      for (const p of r) {
        if (p.N < minN) minN = p.N;
        if (p.N > maxN) maxN = p.N;
        const m = Math.hypot(p.Mx, p.My);
        if (m > mMax) mMax = m;
      }
    }
    const nSpan = Math.max(1, maxN - minN);
    const nMid = 0.5 * (minN + maxN);
    const mapPos = (N: number, Mx: number, My: number): [number, number, number] => [
      (Mx / mMax) * 1.45,
      ((N - nMid) / nSpan) * 2.8,
      (My / mMax) * 1.45,
    ];

    // Build smooth indexed BufferGeometry with vertex color by axial height
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const cBot = new THREE.Color('#f43f5e');
    const cMid = new THREE.Color('#0ea5e9');
    const cTop = new THREE.Color('#10b981');

    for (let r = 0; r < nRings; r++) {
      const u = r / Math.max(1, nRings - 1);
      const col = u < 0.5 ? cBot.clone().lerp(cMid, u * 2) : cMid.clone().lerp(cTop, (u - 0.5) * 2);
      for (let a = 0; a < nAng; a++) {
        const p = rings[r][a];
        const [x, y, z] = mapPos(p.N, p.Mx, p.My);
        positions.push(x, y, z);
        colors.push(col.r, col.g, col.b);
      }
    }

    for (let r = 0; r < nRings - 1; r++) {
      for (let a = 0; a < nAng; a++) {
        const aNext = (a + 1) % nAng;
        const i0 = r * nAng + a;
        const i1 = r * nAng + aNext;
        const i2 = (r + 1) * nAng + a;
        const i3 = (r + 1) * nAng + aNext;
        indices.push(i0, i1, i3, i0, i3, i2);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    // 8 Meridian lines for crisp engineering readability
    const meridians: [number, number, number][][] = [];
    for (let k = 0; k < 8; k++) {
      const a = Math.round((k * nAng) / 8) % nAng;
      meridians.push(rings.map((ring) => mapPos(ring[a].N, ring[a].Mx, ring[a].My)));
    }

    // Active N horizontal slice ring
    const ac = result.activeCaseResult;
    const ringPts: [number, number, number][] =
      result.biaxialSliceExact.length > 2
        ? [
            ...result.biaxialSliceExact.map((p) => mapPos(ac.N_kN, p.Mx_kNm, p.My_kNm)),
            mapPos(ac.N_kN, result.biaxialSliceExact[0].Mx_kNm, result.biaxialSliceExact[0].My_kNm),
          ]
        : [];

    // Enabled load case 3D markers
    const spheres = result.caseResults
      .filter((c) => c.enabled)
      .map((c) => ({
        id: c.caseId,
        pos: mapPos(c.N_kN, c.Mdx_kNm, c.Mdy_kNm),
        color: c.status === 'FAIL' ? '#ef4444' : c.status === 'WARN' ? '#f59e0b' : '#22c55e',
        isActive: c.caseId === ac.caseId,
      }));

    return {
      meshGeom: geom,
      meridianLines: meridians,
      activeRingPts: ringPts,
      caseSpheres: spheres,
      nMin: minN,
      nMax: maxN,
      maxM: mMax,
    };
  }, [result]);

  return (
    <div className="relative h-[285px] w-full rounded-lg border border-slate-800 bg-slate-950 overflow-hidden">
      <Canvas camera={{ position: [3.4, 2.0, 3.4], fov: 38 }} dpr={[1, 2]}>
        <color attach="background" args={['#020617']} />
        <ambientLight intensity={0.85} />
        <directionalLight position={[5, 6, 5]} intensity={1.0} />
        <directionalLight position={[-4, -3, -4]} intensity={0.5} />

        {/* Translucent 3D N-Mx-My Failure Surface */}
        <mesh geometry={meshGeom}>
          <meshStandardMaterial
            vertexColors
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            roughness={0.35}
            depthWrite={false}
          />
        </mesh>

        {/* Meridians */}
        {meridianLines.map((pts, i) => (
          <Line key={`m-${i}`} points={pts} color="#38bdf8" lineWidth={0.9} transparent opacity={0.45} />
        ))}

        {/* Active Axial Level Slice Ring */}
        {activeRingPts.length > 2 && (
          <Line points={activeRingPts} color="#facc15" lineWidth={2.5} />
        )}

        {/* Principal Axes */}
        <Line points={[[-1.8, 0, 0], [1.8, 0, 0]]} color="#ef4444" lineWidth={1} />
        <Line points={[[0, -1.7, 0], [0, 1.7, 0]]} color="#22c55e" lineWidth={1} />
        <Line points={[[0, 0, -1.8], [0, 0, 1.8]]} color="#3b82f6" lineWidth={1} />

        {/* Load Case 3D Points */}
        {caseSpheres.map((s) => (
          <mesh key={s.id} position={s.pos}>
            <sphereGeometry args={[s.isActive ? 0.095 : 0.065, 16, 16]} />
            <meshStandardMaterial
              color={s.color}
              emissive={s.color}
              emissiveIntensity={s.isActive ? 0.7 : 0.3}
            />
          </mesh>
        ))}

        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>

      <div className="absolute top-2 left-2 rounded bg-slate-950/85 border border-slate-800 px-2 py-1 text-[10px] font-mono text-slate-300 pointer-events-none">
        {lang === 'en' ? 'Sampled N–Mx–My Block-model Surface (Drag to Orbit)' : 'N–Mx–My 應力塊模型取樣曲面（拖動旋轉）'}
        <div className="text-[9px] text-slate-400">
          N ∈ [{nMin.toFixed(0)}, {nMax.toFixed(0)}] kN · M_max = {maxM.toFixed(0)} kNm ·{' '}
          <span className="text-yellow-300">━ Active N Slice</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TAB 4: ALONG-HEIGHT INTERNAL FORCE DIAGRAMS (AFD / BMD / SFD)
// ============================================================

function ColumnForceDiagrams({
  lang,
  inputs,
  result,
}: {
  lang: Language;
  inputs: ColumnInputs;
  result: ColumnAnalysisResult;
}) {
  const stations = result.stations;
  const L0 = inputs.clearHeightM;
  const lcrM = Math.min(L0 * 0.45, result.detailing.lcrGoverningMm / 1000);

  const renderStrip = (
    title: string,
    unit: string,
    getVal1: (s: (typeof stations)[number]) => number,
    getVal2: ((s: (typeof stations)[number]) => number) | null,
    color1: string,
    color2: string,
    legend1: string,
    legend2?: string
  ) => {
    const W = 520;
    const H = 82;
    const padL = 46;
    const padR = 16;
    const padT = 16;
    const padB = 18;
    const vals = stations.flatMap((s) => (getVal2 ? [getVal1(s), getVal2(s)] : [getVal1(s)]));
    const peak1 = stations.length > 0 ? Math.max(...stations.map((s) => Math.abs(getVal1(s)))) : 0;
    const peak2 = getVal2 && stations.length > 0 ? Math.max(...stations.map((s) => Math.abs(getVal2(s)))) : null;
    const maxAbs = Math.max(1, ...vals.map((v) => Math.abs(v))) * 1.15;
    const xS = (z: number) => padL + (z / Math.max(L0, 0.1)) * (W - padL - padR);
    const yMid = padT + (H - padT - padB) / 2;
    const yS = (v: number) => yMid - (v / maxAbs) * ((H - padT - padB) / 2);

    const p1 = stations.map((s, i) => `${i === 0 ? 'M' : 'L'} ${xS(s.z).toFixed(1)} ${yS(getVal1(s)).toFixed(1)}`).join(' ');
    const p2 = getVal2
      ? stations.map((s, i) => `${i === 0 ? 'M' : 'L'} ${xS(s.z).toFixed(1)} ${yS(getVal2(s)).toFixed(1)}`).join(' ')
      : '';

    return (
      <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] px-1 mb-0.5">
          <span className="font-semibold text-slate-200">{title}</span>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[9.5px]">
            <span style={{ color: color1 }}>━ {legend1}={peak1.toFixed(1)}</span>
            {legend2 && peak2 !== null && <span style={{ color: color2 }}>╌ {legend2}={peak2.toFixed(1)}</span>}
            <span className="text-slate-400">({unit})</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
          {/* Critical zone shading bottom & top */}
          <rect x={xS(0)} y={padT} width={xS(lcrM) - xS(0)} height={H - padT - padB} fill="rgba(16,185,129,0.09)" />
          <rect x={xS(L0 - lcrM)} y={padT} width={xS(L0) - xS(L0 - lcrM)} height={H - padT - padB} fill="rgba(16,185,129,0.09)" />
          <line x1={padL} y1={yMid} x2={W - padR} y2={yMid} stroke="#334155" strokeWidth="1" />
          {p2 && <path d={p2} fill="none" stroke={color2} strokeWidth="1.5" strokeDasharray="4 3" />}
          <path d={p1} fill="none" stroke={color1} strokeWidth="2.1" />
          <text x={padL - 5} y={padT + 6} textAnchor="end" fill="#64748b" fontSize="8.5" fontFamily="monospace">
            +{maxAbs.toFixed(0)}
          </text>
          <text x={padL - 5} y={H - padB} textAnchor="end" fill="#64748b" fontSize="8.5" fontFamily="monospace">
            -{maxAbs.toFixed(0)}
          </text>
          <text x={xS(0)} y={H - 4} fill="#64748b" fontSize="8" fontFamily="monospace">z=0</text>
          <text x={xS(L0 / 2)} y={H - 4} textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="monospace">
            L₀/2={(L0 / 2).toFixed(2)}m
          </text>
          <text x={xS(L0)} y={H - 4} textAnchor="end" fill="#64748b" fontSize="8" fontFamily="monospace">
            z={L0.toFixed(2)}m
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-1.5" data-testid="column-force-diagrams">
      {renderStrip(
        lang === 'en' ? 'BMD-X along height (incl. P–Δ Madd)' : 'X 軸彎矩圖 BMD-Mx（含二階附加彎矩 Madd）',
        'kN·m',
        (s) => s.MxTotal,
        (s) => s.MxFirst,
        '#f43f5e',
        '#94a3b8',
        'Mx,total',
        'Mx,1st'
      )}
      {renderStrip(
        lang === 'en' ? 'BMD-Y along height (incl. P–Δ Madd)' : 'Y 軸彎矩圖 BMD-My（含二階附加彎矩 Madd）',
        'kN·m',
        (s) => s.MyTotal,
        (s) => s.MyFirst,
        '#c084fc',
        '#94a3b8',
        'My,total',
        'My,1st'
      )}
      {renderStrip(
        lang === 'en' ? 'AFD & SFD along height (N, Vy)' : '軸力圖 AFD 與剪力圖 SFD（N / Vy）',
        'kN',
        (s) => s.N,
        (s) => s.Vy,
        '#10b981',
        '#38bdf8',
        'N',
        'Vy'
      )}
    </div>
  );
}

// ============================================================
// MAIN TABBED PANEL
// ============================================================

export function InteractionDiagramPanel({
  lang,
  inputs,
  result,
  activeTab,
  onChangeTab,
  onSelectLoadCase,
}: InteractionDiagramPanelProps) {
  const tabs: { id: ColumnDiagramTab; label: string }[] = [
    { id: 'nm-2d', label: lang === 'en' ? '2D N–M Curve' : '2D N–M 互動曲線' },
    { id: 'mxmy-slice', label: lang === 'en' ? 'Mx–My Biaxial Slice' : '定 N 雙向切面 Mx–My' },
    { id: 'surface-3d', label: lang === 'en' ? '3D Model Surface' : '3D N–Mx–My 模型曲面' },
    { id: 'forces', label: lang === 'en' ? 'AFD / BMD / SFD' : '沿柱高內力圖' },
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
      {/* Tab Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex flex-wrap items-center gap-1">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => onChangeTab(tb.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === tb.id
                  ? 'bg-sky-600 text-white shadow'
                  : 'bg-slate-950/70 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {lang === 'en' ? 'Governing:' : '主控工況:'}{' '}
          <strong
            className={
              result.governingCaseResult.dcrExact > 1 ? 'text-red-400' : 'text-emerald-300'
            }
          >
            {result.governingCaseResult.caseName.split(' ')[0]} (
            {(result.governingCaseResult.dcrExact * 100).toFixed(1)}%)
          </strong>
        </span>
      </div>

      {activeTab !== 'forces' && (
        <p className="text-[10px] text-slate-400">
          {lang === 'en'
            ? 'Numerical section resistance: Fig. 6.1 uniform block + discrete steel; sampled plots, not nonlinear concrete fibre analysis. Oblique curve holds the compression-normal angle, not a constant moment direction.'
            : '數值截面承載力：Fig. 6.1 均勻應力塊及離散鋼筋；圖形為有限取樣，非混凝土非線性纖維分析。斜向曲線固定受壓法線角，並非固定合彎矩方向。'}
        </p>
      )}

      {/* Active Diagram View */}
      {activeTab === 'nm-2d' && (
        <NMDiagram2D lang={lang} result={result} onSelectLoadCase={onSelectLoadCase} />
      )}
      {activeTab === 'mxmy-slice' && (
        <BiaxialContourSlice lang={lang} inputs={inputs} result={result} />
      )}
      {activeTab === 'surface-3d' && <FailureSurface3D lang={lang} result={result} />}
      {activeTab === 'forces' && (
        <ColumnForceDiagrams lang={lang} inputs={inputs} result={result} />
      )}
    </div>
  );
}
