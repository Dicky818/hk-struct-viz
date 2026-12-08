import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  ColumnAnalysisResult,
  ColumnInputs,
  Language,
  ViewMode3D,
} from '../types/structural';

interface ColumnViewport3DProps {
  lang: Language;
  inputs: ColumnInputs;
  result: ColumnAnalysisResult;
  viewMode: ViewMode3D;
  showLoadArrows: boolean;
  showSectionOverlay: boolean;
}

function utilToColor(u: number): string {
  const t = Math.min(1.2, Math.max(0, u));
  if (t <= 0.5) {
    const f = t / 0.5;
    const r = Math.round(37 + f * (245 - 37));
    const g = Math.round(99 + f * (158 - 99));
    const b = Math.round(235 + f * (11 - 235));
    return `rgb(${r},${g},${b})`;
  }
  const f = Math.min(1, (t - 0.5) / 0.5);
  const r = Math.round(245 + f * (220 - 245));
  const g = Math.round(158 + f * (38 - 158));
  const b = Math.round(11 + f * (38 - 11));
  return `rgb(${r},${g},${b})`;
}

/** 3D Column scene: vertical axis is Y (0 to L0), X is section width b, Z is section depth h */
function ColumnScene({
  inputs,
  result,
  viewMode,
  showLoadArrows,
}: {
  inputs: ColumnInputs;
  result: ColumnAnalysisResult;
  viewMode: ViewMode3D;
  showLoadArrows: boolean;
}) {
  const L0 = inputs.clearHeightM;
  const bM = (inputs.shape === 'circular' ? inputs.diameterMm : inputs.widthMm) / 1000;
  const hM = (inputs.shape === 'circular' ? inputs.diameterMm : inputs.depthMm) / 1000;
  const rM = bM / 2;
  const lcrM = Math.min(L0 * 0.45, result.detailing.lcrGoverningMm / 1000);
  const ac = result.activeCaseResult;

  // Exaggerated deflection scale for 'deformed' view
  const maxDefl = Math.max(
    0.5,
    ...result.stations.map((s) => Math.hypot(s.deflectX_mm, s.deflectY_mm))
  );
  const deflGain = viewMode === 'deformed' ? (L0 * 0.085) / (maxDefl / 1000) : 0;

  const sampleDefl = (zM: number): [number, number] => {
    if (deflGain === 0 || result.stations.length < 2) return [0, 0];
    const u = Math.min(1, Math.max(0, zM / Math.max(L0, 0.1)));
    const idxF = u * (result.stations.length - 1);
    const i0 = Math.floor(idxF);
    const i1 = Math.min(result.stations.length - 1, i0 + 1);
    const f = idxF - i0;
    const dx =
      (result.stations[i0].deflectX_mm * (1 - f) + result.stations[i1].deflectX_mm * f) / 1000;
    const dy =
      (result.stations[i0].deflectY_mm * (1 - f) + result.stations[i1].deflectY_mm * f) / 1000;
    return [dx * deflGain, dy * deflGain];
  };

  // Stacked concrete slices for heatmap / deformed mode
  const slices = useMemo(() => {
    const nSeg = 24;
    const dZ = L0 / nSeg;
    const out: {
      zMid: number;
      dx: number;
      dz: number;
      height: number;
      color: string;
    }[] = [];
    for (let i = 0; i < nSeg; i++) {
      const zMid = (i + 0.5) * dZ;
      const [dx, dz] = sampleDefl(zMid);
      const stIdx = Math.min(
        result.stations.length - 1,
        Math.round((zMid / Math.max(L0, 0.1)) * (result.stations.length - 1))
      );
      const st = result.stations[stIdx];
      const localM = Math.hypot(st.MxTotal, st.MyTotal);
      const ratio = ac.Mres_kNm > 1e-3 ? (localM / ac.Mres_kNm) * ac.dcrExact : ac.dcrExact;
      out.push({
        zMid,
        dx,
        dz,
        height: dZ * 0.985,
        color: utilToColor(ratio),
      });
    }
    return out;
  }, [L0, result.stations, ac.Mres_kNm, ac.dcrExact, deflGain]);

  // Transverse link elevations along height (critical zones bottom & top + general zone mid)
  const linkElevations = useMemo(() => {
    const sCritM = Math.max(0.05, inputs.linkSpacingCritMm / 1000);
    const sGenM = Math.max(0.06, inputs.linkSpacingGenMm / 1000);
    const zs: { z: number; isCrit: boolean }[] = [];
    let z = 0.05;
    while (z < L0 - 0.04) {
      const isCrit = z <= lcrM || z >= L0 - lcrM;
      zs.push({ z, isCrit });
      z += isCrit ? sCritM : sGenM;
    }
    return zs;
  }, [L0, lcrM, inputs.linkSpacingCritMm, inputs.linkSpacingGenMm]);

  // Helical spiral 3D polyline points for Circular Spiral column
  const spiralSegments = useMemo(() => {
    if (inputs.shape !== 'circular' || inputs.circLinkType !== 'spiral') return null;
    const rLoop = Math.max(0.04, rM - inputs.coverMm / 1000 - inputs.linkDia / 2000);
    const sCritM = Math.max(0.05, inputs.linkSpacingCritMm / 1000);
    const sGenM = Math.max(0.06, inputs.linkSpacingGenMm / 1000);

    const buildHelix = (zStart: number, zEnd: number, pitch: number): [number, number, number][] => {
      const pts: [number, number, number][] = [];
      const turns = Math.max(1, (zEnd - zStart) / pitch);
      const steps = Math.min(260, Math.max(24, Math.round(turns * 18)));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const z = zStart + u * (zEnd - zStart);
        const theta = u * turns * Math.PI * 2;
        const [dx, dz] = sampleDefl(z);
        pts.push([rLoop * Math.cos(theta) + dx, z, rLoop * Math.sin(theta) + dz]);
      }
      return pts;
    };

    return {
      bot: buildHelix(0.04, lcrM, sCritM),
      mid: lcrM < L0 - lcrM ? buildHelix(lcrM, L0 - lcrM, sGenM) : [],
      top: buildHelix(L0 - lcrM, L0 - 0.04, sCritM),
    };
  }, [inputs.shape, inputs.circLinkType, rM, inputs.coverMm, inputs.linkDia, inputs.linkSpacingCritMm, inputs.linkSpacingGenMm, L0, lcrM, deflGain]);

  // Rectangular link loop dimensions
  const rectLinkX = Math.max(0.04, bM / 2 - inputs.coverMm / 1000);
  const rectLinkZ = Math.max(0.04, hM / 2 - inputs.coverMm / 1000);
  const circLinkR = Math.max(0.04, rM - inputs.coverMm / 1000 - inputs.linkDia / 2000);

  // Longitudinal bar curves (for deformed view) or straight cylinders (for rebar view)
  const barCurves = useMemo(() => {
    if (deflGain === 0) return null;
    return result.bars.map((bar) => {
      const pts: [number, number, number][] = [];
      const nP = 18;
      for (let i = 0; i <= nP; i++) {
        const z = (i / nP) * L0;
        const [dx, dz] = sampleDefl(z);
        pts.push([bar.x / 1000 + dx, z, -bar.y / 1000 + dz]);
      }
      return { bar, pts };
    });
  }, [result.bars, L0, deflGain]);

  const activeLc =
    inputs.loadCases.find((c) => c.id === inputs.activeLoadCaseId) ?? inputs.loadCases[0];

  return (
    <group position={[0, -L0 / 2, 0]}>
      {/* Bottom & Top Slab / Joint Reference Plates */}
      <mesh position={[0, -0.07, 0]}>
        <boxGeometry args={[bM + 0.65, 0.14, hM + 0.65]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} metalness={0.1} />
      </mesh>
      <mesh position={[sampleDefl(L0)[0], L0 + 0.07, sampleDefl(L0)[1]]}>
        <boxGeometry args={[bM + 0.65, 0.14, hM + 0.65]} />
        <meshStandardMaterial color="#1e293b" transparent opacity={0.45} roughness={0.85} />
      </mesh>

      {/* Concrete Column Body */}
      {viewMode === 'rebar' ? (
        <mesh position={[0, L0 / 2, 0]}>
          {inputs.shape === 'circular' ? (
            <cylinderGeometry args={[rM, rM, L0, 36]} />
          ) : (
            <boxGeometry args={[bM, L0, hM]} />
          )}
          <meshPhysicalMaterial
            color="#94a3b8"
            transparent
            opacity={0.22}
            roughness={0.35}
            depthWrite={false}
          />
        </mesh>
      ) : (
        slices.map((s, idx) => (
          <mesh key={idx} position={[s.dx, s.zMid, s.dz]}>
            {inputs.shape === 'circular' ? (
              <cylinderGeometry args={[rM, rM, s.height, 28]} />
            ) : (
              <boxGeometry args={[bM, s.height, hM]} />
            )}
            <meshStandardMaterial
              color={viewMode === 'heatmap' ? s.color : '#64748b'}
              transparent={viewMode === 'deformed'}
              opacity={viewMode === 'deformed' ? 0.42 : 0.9}
              roughness={0.45}
            />
          </mesh>
        ))
      )}

      {/* Critical Zone lcr boundary rings (amber dashed cue) */}
      {[lcrM, L0 - lcrM].map((zRing, i) => {
        const [dx, dz] = sampleDefl(zRing);
        const pad = 0.014;
        const pts: [number, number, number][] =
          inputs.shape === 'circular'
            ? Array.from({ length: 33 }, (_, k) => {
                const a = (2 * Math.PI * k) / 32;
                return [(rM + pad) * Math.cos(a) + dx, zRing, (rM + pad) * Math.sin(a) + dz];
              })
            : [
                [-bM / 2 - pad + dx, zRing, -hM / 2 - pad + dz],
                [bM / 2 + pad + dx, zRing, -hM / 2 - pad + dz],
                [bM / 2 + pad + dx, zRing, hM / 2 + pad + dz],
                [-bM / 2 - pad + dx, zRing, hM / 2 + pad + dz],
                [-bM / 2 - pad + dx, zRing, -hM / 2 - pad + dz],
              ];
        return <Line key={`lcr-${i}`} points={pts} color="#f59e0b" lineWidth={1.5} dashed dashSize={0.04} gapSize={0.03} />;
      })}

      {/* Longitudinal Rebars */}
      {viewMode !== 'heatmap' &&
        (barCurves
          ? barCurves.map(({ bar, pts }) => (
              <Line
                key={bar.id}
                points={pts}
                color={bar.isCorner && inputs.useEnlargedCorners ? '#f97316' : '#f59e0b'}
                lineWidth={Math.max(2, bar.dia / 9)}
              />
            ))
          : result.bars.map((bar) => (
              <mesh
                key={bar.id}
                position={[bar.x / 1000, L0 / 2, -bar.y / 1000]}
              >
                <cylinderGeometry args={[bar.dia / 2000, bar.dia / 2000, L0 - 0.04, 10]} />
                <meshStandardMaterial
                  color={bar.isCorner && inputs.useEnlargedCorners ? '#f97316' : '#f59e0b'}
                  metalness={0.55}
                  roughness={0.35}
                />
              </mesh>
            )))}

      {/* Transverse Links / Helical Spiral */}
      {viewMode !== 'heatmap' &&
        (spiralSegments ? (
          <group>
            <Line points={spiralSegments.bot} color="#10b981" lineWidth={2.0} />
            {spiralSegments.mid.length > 1 && (
              <Line points={spiralSegments.mid} color="#38bdf8" lineWidth={1.3} />
            )}
            <Line points={spiralSegments.top} color="#10b981" lineWidth={2.0} />
          </group>
        ) : (
          linkElevations.map(({ z, isCrit }, idx) => {
            const [dx, dz] = sampleDefl(z);
            const color = isCrit ? '#10b981' : '#38bdf8';
            const lw = isCrit ? 1.8 : 1.1;
            if (inputs.shape === 'circular') {
              const pts: [number, number, number][] = Array.from({ length: 29 }, (_, k) => {
                const a = (2 * Math.PI * k) / 28;
                return [circLinkR * Math.cos(a) + dx, z, circLinkR * Math.sin(a) + dz];
              });
              return <Line key={idx} points={pts} color={color} lineWidth={lw} />;
            }
            const pts: [number, number, number][] = [
              [-rectLinkX + dx, z, -rectLinkZ + dz],
              [rectLinkX + dx, z, -rectLinkZ + dz],
              [rectLinkX + dx, z, rectLinkZ + dz],
              [-rectLinkX + dx, z, rectLinkZ + dz],
              [-rectLinkX + dx, z, -rectLinkZ + dz],
            ];
            return <Line key={idx} points={pts} color={color} lineWidth={lw} />;
          })
        ))}

      {/* Axial & Biaxial Load Arrows */}
      {showLoadArrows && activeLc && (
        <group position={[sampleDefl(L0)[0], L0 + 0.16, sampleDefl(L0)[1]]}>
          {/* Axial Load N Arrow */}
          {Math.abs(activeLc.N_kN) > 1 && (
            <group position={[0, 0.45, 0]}>
              <mesh position={[0, 0.25, 0]}>
                <cylinderGeometry args={[0.028, 0.028, 0.55, 10]} />
                <meshStandardMaterial color={activeLc.N_kN >= 0 ? '#ef4444' : '#38bdf8'} />
              </mesh>
              <mesh
                position={[0, activeLc.N_kN >= 0 ? -0.05 : 0.55, 0]}
                rotation={[activeLc.N_kN >= 0 ? Math.PI : 0, 0, 0]}
              >
                <coneGeometry args={[0.075, 0.16, 12]} />
                <meshStandardMaterial color={activeLc.N_kN >= 0 ? '#ef4444' : '#38bdf8'} />
              </mesh>
            </group>
          )}
          {/* Top Moment Resultant Vector Ring Indicator */}
          {Math.hypot(ac.Mdx_kNm, ac.Mdy_kNm) > 1 && (
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
              <torusGeometry args={[Math.max(bM, hM) * 0.55, 0.016, 8, 32, Math.PI * 1.4]} />
              <meshStandardMaterial color="#c084fc" />
            </mesh>
          )}
        </group>
      )}

      {/* Subtle Ground Grid */}
      <Grid
        position={[0, -0.141, 0]}
        args={[8, 8]}
        cellSize={0.5}
        cellColor="#1e293b"
        sectionSize={2}
        sectionColor="#334155"
        fadeDistance={12}
      />
    </group>
  );
}

/** Live 2D Cross-Section SVG Overlay with inclined neutral axis & concrete compression block */
function LiveCrossSectionOverlay({
  lang,
  inputs,
  result,
}: {
  lang: Language;
  inputs: ColumnInputs;
  result: ColumnAnalysisResult;
}) {
  const ac = result.activeCaseResult;
  const b = inputs.shape === 'circular' ? inputs.diameterMm : inputs.widthMm;
  const h = inputs.shape === 'circular' ? inputs.diameterMm : inputs.depthMm;
  const maxDim = Math.max(b, h);
  const pad = maxDim * 0.18;
  const vbHalf = maxDim / 2 + pad;
  const scale = 112 / (2 * vbHalf);

  const toSvgX = (xMm: number) => 64 + xMm * scale;
  const toSvgY = (yMm: number) => 64 - yMm * scale; // +y up in section -> -y in SVG

  // Neutral axis and stress block geometry
  const alpha = ac.compressionAxisAngleRad;
  const ux = Math.sin(alpha);
  const uy = Math.cos(alpha);
  const pMax =
    inputs.shape === 'circular'
      ? inputs.diameterMm / 2
      : (b / 2) * Math.abs(ux) + (h / 2) * Math.abs(uy);

  const xDepth = ac.neutralAxisDepthMm;
  const naOffset = pMax - xDepth; // dot(p, u) = naOffset
  // Tangent vector perpendicular to u
  const tx = -uy;
  const ty = ux;
  const naSpan = maxDim * 0.72;
  const showNA = Number.isFinite(xDepth) && xDepth > 1 && xDepth < maxDim * 2.5;
  const naP1 = [naOffset * ux - naSpan * tx, naOffset * uy - naSpan * ty];
  const naP2 = [naOffset * ux + naSpan * tx, naOffset * uy + naSpan * ty];

  // Compression zone clip polygon (large rectangle on side dot(p,u) >= pMax - s)
  const sDepth = Math.min(result.stressBlockFactor * xDepth, 2 * pMax);
  const sCut = pMax - sDepth;
  const big = maxDim * 1.6;
  const compPolyPts =
    xDepth > 1e5
      ? [
          [-big, -big],
          [big, -big],
          [big, big],
          [-big, big],
        ]
      : [
          [sCut * ux - big * tx, sCut * uy - big * ty],
          [sCut * ux + big * tx, sCut * uy + big * ty],
          [(sCut + big) * ux + big * tx, (sCut + big) * uy + big * ty],
          [(sCut + big) * ux - big * tx, (sCut + big) * uy - big * ty],
        ];

  const clipId = 'col-sec-clip';

  return (
    <div className="absolute bottom-2.5 right-2.5 rounded-lg border border-slate-700/80 bg-slate-950/90 backdrop-blur p-2 shadow-xl pointer-events-none">
      <div className="flex items-center justify-between gap-2 text-[10px] mb-1">
        <span className="font-semibold text-slate-200">
          {lang === 'en' ? 'Capacity-state Section & NA' : '承載力狀態截面與中性軸'}
        </span>
        <span className="font-mono text-amber-300">
          x={xDepth > 9999 ? '∞' : `${xDepth.toFixed(0)}`}mm
        </span>
      </div>
      <svg width="128" height="128" viewBox="0 0 128 128" className="block">
        <defs>
          <clipPath id={clipId}>
            {inputs.shape === 'circular' ? (
              <circle cx="64" cy="64" r={(inputs.diameterMm / 2) * scale} />
            ) : (
              <rect
                x={toSvgX(-b / 2)}
                y={toSvgY(h / 2)}
                width={b * scale}
                height={h * scale}
              />
            )}
          </clipPath>
        </defs>

        {/* Coordinate axes X-X, Y-Y */}
        <line x1="6" y1="64" x2="122" y2="64" stroke="#334155" strokeWidth="0.8" strokeDasharray="2 2" />
        <line x1="64" y1="6" x2="64" y2="122" stroke="#334155" strokeWidth="0.8" strokeDasharray="2 2" />

        {/* Section outline */}
        {inputs.shape === 'circular' ? (
          <circle
            cx="64"
            cy="64"
            r={(inputs.diameterMm / 2) * scale}
            fill="#0f172a"
            stroke="#64748b"
            strokeWidth="1.4"
          />
        ) : (
          <rect
            x={toSvgX(-b / 2)}
            y={toSvgY(h / 2)}
            width={b * scale}
            height={h * scale}
            fill="#0f172a"
            stroke="#64748b"
            strokeWidth="1.4"
          />
        )}

        {/* Shaded concrete compression block */}
        <polygon
          points={compPolyPts.map(([px, py]) => `${toSvgX(px).toFixed(1)},${toSvgY(py).toFixed(1)}`).join(' ')}
          fill="rgba(56, 189, 248, 0.28)"
          clipPath={`url(#${clipId})`}
        />

        {/* Neutral Axis Line */}
        {showNA && (
          <line
            x1={toSvgX(naP1[0])}
            y1={toSvgY(naP1[1])}
            x2={toSvgX(naP2[0])}
            y2={toSvgY(naP2[1])}
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
        )}

        {/* Rebars coloured by limiting capacity-state strain, not demand-state strain. */}
        {result.bars.map((bar, idx) => {
          const eps = ac.barStrains[idx] ?? 0;
          const fill =
            eps >= 0 ? '#38bdf8' : eps <= -0.00217 ? '#ef4444' : '#f59e0b';
          return (
            <circle
              key={bar.id}
              cx={toSvgX(bar.x)}
              cy={toSvgY(bar.y)}
              r={Math.max(2.3, (bar.dia / 2) * scale * 1.15)}
              fill={fill}
              stroke="#020617"
              strokeWidth="0.7"
            />
          );
        })}

        <text x="115" y="61" fill="#64748b" fontSize="8" fontFamily="monospace">X</text>
        <text x="67" y="13" fill="#64748b" fontSize="8" fontFamily="monospace">Y</text>
      </svg>
      <div className="flex items-center justify-between text-[9px] text-slate-400 mt-0.5 font-mono">
        <span className="text-sky-300">● {lang === 'en' ? 'Comp' : '受壓'}</span>
        <span className="text-red-400">● {lang === 'en' ? 'Tens' : '受拉'}</span>
        <span className="text-amber-300">-- NA</span>
      </div>
      <div className="mt-1 max-w-[210px] text-[9px] text-slate-400">
        {lang === 'en'
          ? 'Limiting block-model state at N and demand direction; not strains under applied demand. Circle overlay is schematic.'
          : '相同軸力及需求方向之應力塊極限狀態，非實際荷載應變；圓形覆圖為示意。'}
      </div>
    </div>
  );
}

export function ColumnViewport3D({
  lang,
  inputs,
  result,
  viewMode,
  showLoadArrows,
  showSectionOverlay,
}: ColumnViewport3DProps) {
  const camDist = Math.max(3.8, inputs.clearHeightM * 1.25);

  return (
    <div className="relative h-full w-full rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 overflow-hidden">
      <Canvas
        camera={{ position: [camDist * 0.72, camDist * 0.35, camDist * 0.78], fov: 40 }}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#020617']} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[5, 8, 6]} intensity={1.1} />
        <directionalLight position={[-4, 3, -5]} intensity={0.45} />

        <ColumnScene
          inputs={inputs}
          result={result}
          viewMode={viewMode}
          showLoadArrows={showLoadArrows}
        />

        <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={1.5} maxDistance={22} />
      </Canvas>

      {/* Top-Left Legend Overlay */}
      <div className="absolute top-2.5 left-2.5 rounded-lg border border-slate-800/90 bg-slate-950/80 backdrop-blur px-2.5 py-1.5 text-[10px] space-y-1 pointer-events-none">
        <div className="font-mono font-semibold text-slate-200">
          {inputs.shape === 'circular'
            ? `Ø${inputs.diameterMm} mm`
            : `${inputs.widthMm}×${inputs.depthMm} mm`}{' '}
          · L₀={inputs.clearHeightM.toFixed(2)}m · {result.barSummaryLabel}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            {lang === 'en' ? 'Main Bars' : '縱向主筋'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {lang === 'en' ? `Crit Zone lcr=${result.detailing.lcrGoverningMm.toFixed(0)}mm` : `臨界區加密 lcr=${result.detailing.lcrGoverningMm.toFixed(0)}mm`}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            {lang === 'en' ? 'General Links' : '一般區箍筋'}
          </span>
        </div>
      </div>

      {/* Live 2D Cross-Section Neutral Axis Overlay */}
      {showSectionOverlay && (
        <LiveCrossSectionOverlay lang={lang} inputs={inputs} result={result} />
      )}
    </div>
  );
}
