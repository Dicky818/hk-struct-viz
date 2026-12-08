import { Canvas } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import { OrbitControls, Line } from '@react-three/drei';
import { InstancedMesh, Object3D } from 'three';
import type { PadFootingInputs, PadFootingResult } from '../engine/padFootingSolver';

function PadFooting3DScene({ inputs, result }: { inputs: PadFootingInputs; result: PadFootingResult }) {
  const lx = inputs.lxM;
  const ly = inputs.lyM;
  const h = inputs.thicknessMm / 1000;
  const cx = inputs.colCxMm / 1000;
  const cy = inputs.colCyMm / 1000;
  const colH = Math.max(0.9, h * 1.4);

  const dAvgM = result.uls.punching.dAvgMm / 1000;
  const hx = cx / 2 + 1.5 * dAvgM;
  const hy = cy / 2 + 1.5 * dAvgM;

  // Bottom rebar mesh preview lines
  const xBars: number[] = [];
  const stepY = Math.max(0.15, inputs.barSpacingXMm / 1000);
  for (let z = -ly / 2 + 0.08; z <= ly / 2 - 0.08; z += stepY) xBars.push(z);
  const yBars: number[] = [];
  const stepX = Math.max(0.15, inputs.barSpacingYMm / 1000);
  for (let x = -lx / 2 + 0.08; x <= lx / 2 - 0.08; x += stepX) yBars.push(x);

  const yRebarX = -h / 2 + inputs.coverMm / 1000 + inputs.barDiaX / 2000;
  const yRebarY = yRebarX + (inputs.barDiaX + inputs.barDiaY) / 2000;
  const xBarsRef = useRef<InstancedMesh>(null);
  const yBarsRef = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new Object3D();
    if (xBarsRef.current) {
      xBars.forEach((z, idx) => {
        dummy.position.set(0, yRebarX, z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        xBarsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      xBarsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (yBarsRef.current) {
      yBars.forEach((x, idx) => {
        dummy.position.set(x, yRebarY, 0);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        yBarsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      yBarsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [xBars, yBars, yRebarX, yRebarY]);

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} />
      <directionalLight position={[-4, 3, -4]} intensity={0.4} />

      {/* Translucent RC Pad */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[lx, h, ly]} />
        <meshStandardMaterial
          color={result.sls.upliftDetected ? '#7f1d1d' : '#334155'}
          transparent
          opacity={0.42}
          roughness={0.6}
        />
      </mesh>

      {/* Column Pedestal */}
      <mesh position={[0, h / 2 + colH / 2, 0]}>
        <boxGeometry args={[cx, colH, cy]} />
        <meshStandardMaterial color="#64748b" transparent opacity={0.85} roughness={0.5} />
      </mesh>

      {/* Bottom Rebar X (Red-Orange) */}
      <instancedMesh ref={xBarsRef} args={[undefined, undefined, Math.max(1, xBars.length)]}>
        <cylinderGeometry args={[inputs.barDiaX / 2000, inputs.barDiaX / 2000, Math.max(0.2, lx - 0.12), 8]} />
        <meshStandardMaterial color="#EF4444" metalness={0.5} roughness={0.3} />
      </instancedMesh>

      {/* Bottom Rebar Y (Cyan-Sky) */}
      <instancedMesh ref={yBarsRef} args={[undefined, undefined, Math.max(1, yBars.length)]}>
        <cylinderGeometry args={[inputs.barDiaY / 2000, inputs.barDiaY / 2000, Math.max(0.2, ly - 0.12), 8]} />
        <meshStandardMaterial color="#38BDF8" metalness={0.5} roughness={0.3} />
      </instancedMesh>

      {/* 1.0d One-Way Shear Critical Line (+X side) */}
      {result.uls.oneWayShearX.applicable && (
        <Line
          points={[
            [cx / 2 + result.uls.flexureX.dMm / 1000, h / 2 + 0.015, -ly / 2],
            [cx / 2 + result.uls.flexureX.dMm / 1000, h / 2 + 0.015, ly / 2],
          ]}
          color="#F59E0B"
          lineWidth={2}
        />
      )}

      {/* 1.5d Punching Perimeter Wireframe (shown if inside footing) */}
      {result.uls.punching.perimeterInsideFooting && (
        <Line
          points={[
            [-hx, h / 2 + 0.01, -hy],
            [hx, h / 2 + 0.01, -hy],
            [hx, h / 2 + 0.01, hy],
            [-hx, h / 2 + 0.01, hy],
            [-hx, h / 2 + 0.01, -hy],
          ]}
          color={result.verdicts.ulsPunching === 'FAIL' ? '#ef4444' : '#10b981'}
          lineWidth={2.5}
        />
      )}

      {/* Ground grid plane */}
      <gridHelper args={[Math.max(lx, ly) * 2.2, 16, '#1e293b', '#0f172a']} position={[0, -h / 2 - 0.005, 0]} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
    </>
  );
}

export function PadFootingViewport3D({
  inputs,
  result,
}: {
  inputs: PadFootingInputs;
  result: PadFootingResult;
}) {
  const maxDim = Math.max(inputs.lxM, inputs.lyM);
  return (
    <div className="relative h-full w-full rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
      <Canvas camera={{ position: [maxDim * 1.15, maxDim * 0.95, maxDim * 1.25], fov: 42 }}>
        <PadFooting3DScene inputs={inputs} result={result} />
      </Canvas>
      <div className="pointer-events-none absolute top-2 left-2 rounded bg-slate-950/80 border border-slate-800 px-2 py-1 text-[10px] text-slate-300 font-mono">
        3D RC Pad ({inputs.lxM.toFixed(2)}m × {inputs.lyM.toFixed(2)}m × {inputs.thicknessMm}mm) · 紅=X筋 / 藍=Y筋 / 框=1.5d 沖切周長
      </div>
    </div>
  );
}

/**
 * 2D Synchronized Plan Bearing Pressure Heatmap + Critical Sections (1.0d One-Way & 1.5d Punching)
 * Shows hatched uplift zone wherever q_gross(x,y) < 0 (NEVER clamps negative pressure to zero).
 */
export function PadFootingPlanHeatmapSVG({
  inputs,
  result,
}: {
  inputs: PadFootingInputs;
  result: PadFootingResult;
}) {
  const W = 540;
  const H = 310;
  const padBox = 200;
  const scale = padBox / Math.max(inputs.lxM, inputs.lyM);
  const drawW = inputs.lxM * scale;
  const drawH = inputs.lyM * scale;
  const cx0 = 215;
  const cy0 = 155;
  const x0 = cx0 - drawW / 2;
  const y0 = cy0 - drawH / 2;

  const N = 8;
  const cellW = drawW / N;
  const cellH = drawH / N;
  const qAvg = result.sls.grossCorners.qAvg;
  const dqX = (6 * inputs.mxSlsKNm) / (inputs.lyM * inputs.lxM * inputs.lxM);
  const dqY = (6 * inputs.mySlsKNm) / (inputs.lxM * inputs.lyM * inputs.lyM);
  const qScaleMax = Math.max(1, result.sls.allowableKPa ?? result.sls.grossCorners.qMax, result.sls.grossCorners.qMax);

  const colorForQ = (q: number) => {
    if (q < -1e-4) return 'url(#upliftHatch)';
    const ratio = Math.min(1.25, Math.max(0, q / qScaleMax));
    if (ratio > 1.0) return '#dc2626';
    if (ratio > 0.85) return '#ea580c';
    if (ratio > 0.65) return '#eab308';
    if (ratio > 0.35) return '#0ea5e9';
    return '#1d4ed8';
  };

  const colW = (inputs.colCxMm / 1000) * scale;
  const colH = (inputs.colCyMm / 1000) * scale;
  const dXpx = (result.uls.flexureX.dMm / 1000) * scale;
  const hxPx = result.uls.punching.hxM * scale;
  const hyPx = result.uls.punching.hyM * scale;
  const oneWayXPos = cx0 + colW / 2 + dXpx;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 print:border-slate-300 print:bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
        <span className="font-semibold text-slate-200 print:text-slate-900">
          SLS 基底總反力雲圖與臨界截面 · Bearing Heatmap & Critical Sections (kPa)
        </span>
        <span className="font-mono text-[10px] text-slate-400">
          q_max={result.sls.grossCorners.qMax.toFixed(1)} · q_min={result.sls.grossCorners.qMin.toFixed(1)} kPa (Gross)
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Pad Footing Bearing Pressure Heatmap">
        <defs>
          <pattern id="upliftHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#450a0a" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#f87171" strokeWidth="2.5" />
          </pattern>
        </defs>
        <rect x="0" y="0" width={W} height={H} rx="8" fill="#020617" className="print:fill-slate-50" />

        {/* 8x8 Pressure Heatmap Cells */}
        {Array.from({ length: N }).map((_, ix) =>
          Array.from({ length: N }).map((__, iy) => {
            const u = -1 + ((ix + 0.5) * 2) / N; // [-1, +1] along X
            const v = 1 - ((iy + 0.5) * 2) / N;  // [+1, -1] along Y (top = +Y)
            const qCell = qAvg + dqX * u + dqY * v;
            return (
              <rect
                key={`${ix}-${iy}`}
                x={x0 + ix * cellW}
                y={y0 + iy * cellH}
                width={cellW + 0.4}
                height={cellH + 0.4}
                fill={colorForQ(qCell)}
                fillOpacity={qCell < 0 ? 0.95 : 0.72}
              />
            );
          })
        )}

        {/* Footing Outline */}
        <rect x={x0} y={y0} width={drawW} height={drawH} fill="none" stroke="#e2e8f0" strokeWidth="2" />

        {/* 1.5d Punching Perimeter */}
        <rect
          x={cx0 - hxPx}
          y={cy0 - hyPx}
          width={hxPx * 2}
          height={hyPx * 2}
          fill="none"
          stroke={
            !result.uls.punching.perimeterInsideFooting
              ? '#f59e0b'
              : result.verdicts.ulsPunching === 'FAIL'
              ? '#ef4444'
              : '#10b981'
          }
          strokeDasharray="6 3"
          strokeWidth="2"
        />

        {/* 1.0d One-Way Shear Critical Line (+X side) */}
        {result.uls.oneWayShearX.applicable && (
          <line
            x1={oneWayXPos}
            y1={y0}
            x2={oneWayXPos}
            y2={y0 + drawH}
            stroke="#fde047"
            strokeDasharray="4 3"
            strokeWidth="2"
          />
        )}

        {/* Column Face Section & Column Box */}
        <rect
          x={cx0 - colW / 2}
          y={cy0 - colH / 2}
          width={colW}
          height={colH}
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="2"
        />
        <text x={cx0} y={cy0 + 4} textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
          COL
        </text>

        {/* 4 Corner Pressure Callouts (kPa) */}
        <text x={x0 - 6} y={y0 + 10} textAnchor="end" fill={result.sls.grossCorners.qMP < 0 ? '#fca5a5' : '#e2e8f0'} fontSize="10" fontFamily="monospace">
          {result.sls.grossCorners.qMP.toFixed(1)}
        </text>
        <text x={x0 + drawW + 6} y={y0 + 10} textAnchor="start" fill={result.sls.grossCorners.qPP < 0 ? '#fca5a5' : '#e2e8f0'} fontSize="10" fontFamily="monospace">
          {result.sls.grossCorners.qPP.toFixed(1)}
        </text>
        <text x={x0 - 6} y={y0 + drawH - 2} textAnchor="end" fill={result.sls.grossCorners.qMM < 0 ? '#fca5a5' : '#e2e8f0'} fontSize="10" fontFamily="monospace">
          {result.sls.grossCorners.qMM.toFixed(1)}
        </text>
        <text x={x0 + drawW + 6} y={y0 + drawH - 2} textAnchor="start" fill={result.sls.grossCorners.qPM < 0 ? '#fca5a5' : '#e2e8f0'} fontSize="10" fontFamily="monospace">
          {result.sls.grossCorners.qPM.toFixed(1)}
        </text>

        {/* Dimension labels */}
        <text x={cx0} y={y0 + drawH + 18} textAnchor="middle" fill="#94a3b8" fontSize="11">
          Lx = {inputs.lxM.toFixed(2)} m (X)
        </text>
        <text
          x={x0 - 38}
          y={cy0}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="11"
          transform={`rotate(-90 ${x0 - 38} ${cy0})`}
        >
          Ly = {inputs.lyM.toFixed(2)} m (Y)
        </text>

        {/* Right-side Legend & Unit Scale */}
        <g transform="translate(385, 36)">
          <text x="0" y="0" fill="#cbd5e1" fontSize="10.5" fontWeight="700">
            反力刻度 Scale (kPa)
          </text>
          {[
            { label: `> qa (${qScaleMax.toFixed(0)}+)`, color: '#dc2626' },
            { label: `85–100% qa`, color: '#ea580c' },
            { label: `65–85% qa`, color: '#eab308' },
            { label: `35–65% qa`, color: '#0ea5e9' },
            { label: `0–35% qa`, color: '#1d4ed8' },
            { label: `< 0 脫空 Uplift`, color: 'url(#upliftHatch)' },
          ].map((item, idx) => (
            <g key={item.label} transform={`translate(0, ${14 + idx * 19})`}>
              <rect x="0" y="0" width="14" height="12" rx="2" fill={item.color} stroke="#475569" strokeWidth="0.8" />
              <text x="20" y="10" fill="#94a3b8" fontSize="9.5">
                {item.label}
              </text>
            </g>
          ))}
          <g transform="translate(0, 145)">
            <text x="0" y="0" fill="#cbd5e1" fontSize="10.5" fontWeight="700">
              臨界線 Critical Lines
            </text>
            <line x1="0" y1="14" x2="18" y2="14" stroke="#38bdf8" strokeWidth="2" />
            <text x="24" y="18" fill="#94a3b8" fontSize="9.5">柱面抗彎 Cl. 6.7.1.2</text>
            <line x1="0" y1="32" x2="18" y2="32" stroke="#fde047" strokeDasharray="4 3" strokeWidth="2" />
            <text x="24" y="36" fill="#94a3b8" fontSize="9.5">1.0d 單向剪 Cl. 6.7.2.4(a)</text>
            <line x1="0" y1="50" x2="18" y2="50" stroke="#10b981" strokeDasharray="6 3" strokeWidth="2" />
            <text x="24" y="54" fill="#94a3b8" fontSize="9.5">1.5d 沖切 Cl. 6.7.2.4(b)</text>
          </g>
        </g>
      </svg>
    </div>
  );
}
