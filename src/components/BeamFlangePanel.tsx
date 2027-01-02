import { NumericParamField } from './NumericParamField';
import type { BeamAnalysisResult, BeamInputs, BeamSectionType } from '../types/structural';
import type { FlangeGeometryTrace } from '../engine/beamFlangeTrace';

interface BeamFlangePanelProps {
  sectionType: Exclude<BeamSectionType, 'rectangular'>;
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  flange: FlangeGeometryTrace;
  onChange: <K extends keyof BeamInputs>(key: K, value: BeamInputs[K]) => void;
}

const fmt = (v: number) => Number(v.toFixed(2)).toString();

/**
 * Compact live SVG T-Beam / L-Beam schematic clarifying bw, hf, available bi, and effective beff at a glance.
 */
function BeamFlangeSchematicSvg({
  sectionType,
  bwMm,
  hMm,
  hfMm,
  biMm,
  beffMm,
}: {
  sectionType: 't-beam' | 'l-beam';
  bwMm: number;
  hMm: number;
  hfMm: number;
  biMm: number;
  beffMm: number;
}) {
  const isT = sectionType === 't-beam';
  const W = 280;
  const H = 96;
  // Normalize visual proportions cleanly so every geometry remains legible
  const webW = 44;
  const totalFlangeW = isT ? 210 : 128;
  const halfAvailW = isT ? (totalFlangeW - webW) / 2 : totalFlangeW - webW;
  const effRatio = biMm > 0 ? Math.min(1, Math.max(0.18, (beffMm - bwMm) / ((isT ? 2 : 1) * biMm))) : 0.25;
  const effSideW = halfAvailW * effRatio;
  const flH = Math.min(26, Math.max(14, (hfMm / Math.max(250, hMm)) * 56));
  const webH = 54;
  const topY = 24;
  const webX = isT ? (W - webW) / 2 : 52;
  const availLeftX = isT ? webX - halfAvailW : webX;
  const availRightX = webX + webW + halfAvailW;
  const effLeftX = isT ? webX - effSideW : webX;
  const effRightX = webX + webW + effSideW;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-[94px] rounded border border-slate-800 bg-slate-950/85"
      role="img"
      aria-label={`${isT ? 'T-Beam' : 'L-Beam'} effective flange schematic: bw=${bwMm}mm, hf=${hfMm}mm, bi=${biMm}mm, beff=${beffMm}mm`}
      data-testid="beam-flange-schematic-svg"
    >
      {/* Full available slab width (dashed outer boundary = b = bw + n*bi) */}
      <rect
        x={availLeftX}
        y={topY}
        width={availRightX - availLeftX}
        height={flH}
        fill="rgba(51,65,85,0.28)"
        stroke="#64748b"
        strokeDasharray="3 2"
        strokeWidth="1"
      />
      {/* Effective flange width beff (highlighted amber) */}
      <rect
        x={effLeftX}
        y={topY}
        width={effRightX - effLeftX}
        height={flH}
        fill="rgba(245,158,11,0.24)"
        stroke="#f59e0b"
        strokeWidth="1.5"
      />
      {/* Web drop below flange */}
      <rect
        x={webX}
        y={topY + flH}
        width={webW}
        height={webH - flH}
        fill="rgba(56,189,248,0.16)"
        stroke="#38bdf8"
        strokeWidth="1.4"
      />

      {/* Top dimension line: beff */}
      <line x1={effLeftX} y1={13} x2={effRightX} y2={13} stroke="#fbbf24" strokeWidth="1.2" />
      <line x1={effLeftX} y1={9} x2={effLeftX} y2={17} stroke="#fbbf24" strokeWidth="1.2" />
      <line x1={effRightX} y1={9} x2={effRightX} y2={17} stroke="#fbbf24" strokeWidth="1.2" />
      <text x={(effLeftX + effRightX) / 2} y={10} textAnchor="middle" fill="#fcd34d" fontSize="9.5" fontWeight="700" fontFamily="monospace">
        b_eff = {fmt(beffMm)} mm
      </text>

      {/* Right bi callout */}
      <line x1={webX + webW} y1={topY + flH + 8} x2={availRightX} y2={topY + flH + 8} stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />
      <text x={(webX + webW + availRightX) / 2} y={topY + flH + 17} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
        bi={fmt(biMm)}
      </text>

      {/* Left hf label */}
      <text x={availLeftX - 4} y={topY + flH / 2 + 3} textAnchor="end" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">
        hf={hfMm}
      </text>

      {/* Bottom bw label */}
      <text x={webX + webW / 2} y={topY + webH + 12} textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontWeight="700" fontFamily="monospace">
        bw={bwMm}
      </text>
    </svg>
  );
}

/**
 * Concise, scannable Beam Flange Width control card (HK BD CoP 2013 Cl. 5.2.1.2 Eq. 5.1–5.3).
 * Replaces dense inline prose walls with a live schematic, 3-candidate comparison grid,
 * and collapsible definitions/assumptions disclosure.
 */
export function BeamFlangePanel({
  sectionType,
  inputs,
  result,
  flange,
  onChange,
}: BeamFlangePanelProps) {
  const isManual = inputs.flangeWidthMode === 'manual';
  const maxSpanM = Math.max(...result.spanLengthsM);
  const shearLimitMm = 0.1 * flange.lpiMm;
  const triggersInterfaceShear = flange.beffEachSideMm > shearLimitMm;

  const candidateCards = [
    { key: 'a', formula: '0.2bi + 0.1lpi', value: flange.candidatesMm[0] },
    { key: 'b', formula: '0.2lpi', value: flange.candidatesMm[1] },
    { key: 'c', formula: 'bi', value: flange.candidatesMm[2] },
  ];

  return (
    <div className="rounded-lg border border-amber-500/35 bg-amber-950/15 p-2.5 space-y-2.5">
      {/* Header + Auto / Manual Mode Switch */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-amber-300">
          有效翼緣寬度 Design b_eff (Cl. 5.2.1.2)
        </span>
        <div className="inline-flex rounded border border-slate-700 bg-slate-950 p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => onChange('flangeWidthMode', 'auto')}
            className={`rounded px-1.5 py-0.5 font-semibold ${
              !isManual ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            自動 Auto
          </button>
          <button
            type="button"
            onClick={() => onChange('flangeWidthMode', 'manual')}
            className={`rounded px-1.5 py-0.5 font-semibold ${
              isManual ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            自訂 Manual
          </button>
        </div>
      </div>

      {/* Live Mini SVG Schematic */}
      <BeamFlangeSchematicSvg
        sectionType={sectionType}
        bwMm={inputs.widthMm}
        hMm={inputs.depthMm}
        hfMm={result.flangeThicknessMm}
        biMm={flange.biMm}
        beffMm={result.effectiveFlangeWidthMm}
      />

      {/* Geometry Sliders */}
      <NumericParamField
        label="翼緣厚 Flange hf"
        value={inputs.flangeThicknessMm ?? 150}
        min={80}
        max={Math.max(100, inputs.depthMm - 100)}
        step={10}
        unit="mm"
        integerOnly
        onChange={(v) => onChange('flangeThicknessMm', v)}
      />

      <NumericParamField
        label="單側可用寬 Available bi"
        value={inputs.slabClearDistMm ?? 2000}
        min={0}
        max={6000}
        step={50}
        unit="mm"
        integerOnly
        onChange={(v) => onChange('slabClearDistMm', v)}
      />

      {isManual && (
        <NumericParamField
          label="手動總有效寬 Total beff"
          value={inputs.flangeWidthMm ?? Math.max(inputs.widthMm * 3, 1000)}
          min={inputs.widthMm}
          max={4000}
          step={25}
          unit="mm"
          integerOnly
          onChange={(v) => onChange('flangeWidthMm', v)}
        />
      )}

      {/* Compact 3-Candidate Comparison Grid */}
      <div
        data-testid="beam-flange-candidates"
        className="rounded-md border border-slate-700/80 bg-slate-950/75 p-2 space-y-2 text-[10px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-1">
          <span className="font-mono text-slate-300">
            l_pi ≈ {flange.lpiFactor}×{fmt(maxSpanM * 1000)} = <strong className="text-sky-300">{fmt(flange.lpiMm)}</strong> mm
          </span>
          <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 font-mono font-bold text-amber-200">
            b_eff = {fmt(result.effectiveFlangeWidthMm)} mm {isManual ? '(Manual)' : ''}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {candidateCards.map((c) => {
            const isGov = c.value === flange.beffEachSideMm;
            return (
              <div
                key={c.key}
                className={`rounded border px-1.5 py-1 text-center font-mono ${
                  isGov
                    ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400'
                }`}
              >
                <div className="text-[9px] truncate">{c.formula}</div>
                <div className="text-[11px] font-bold">{fmt(c.value)}</div>
                {isGov && <div className="text-[8.5px] text-emerald-300 font-semibold">★ 主控 Min</div>}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px] text-slate-300 pt-0.5 border-t border-slate-800/80">
          <span>
            b_eff,auto = {inputs.widthMm} + {flange.sideCount}×{fmt(flange.beffEachSideMm)} ={' '}
            <strong className="text-sky-200">{fmt(flange.autoBeffMm)}</strong> mm
          </span>
          <span className="text-slate-400">≤ b ({fmt(flange.geometryCapMm)})</span>
        </div>

        {isManual && result.effectiveFlangeWidthMm > flange.geometryCapMm && (
          <div className="rounded bg-red-950/40 border border-red-500/40 px-1.5 py-1 text-[9.5px] text-red-200">
            ⚠ 手動 b_eff 超出模型幾何上限 b = {fmt(flange.geometryCapMm)} mm，請核實實際翼緣幾何。
          </div>
        )}

        <div
          className={`rounded px-1.5 py-1 text-[9.5px] leading-snug ${
            triggersInterfaceShear
              ? 'bg-amber-950/50 border border-amber-500/35 text-amber-200'
              : 'bg-slate-900/80 border border-slate-800 text-slate-300'
          }`}
        >
          {triggersInterfaceShear
            ? `⚠ Note 1(a)：b_eff,i (${fmt(flange.beffEachSideMm)}) > 0.1 l_pi (${fmt(shearLimitMm)}) mm — 須另核翼緣界面剪力與橫向鋼筋（本引擎未檢核）。`
            : `✓ Note 1(a)：b_eff,i (${fmt(flange.beffEachSideMm)}) ≤ 0.1 l_pi (${fmt(shearLimitMm)}) mm（無額外界面剪力寬度觸發）。`}
        </div>
      </div>

      {/* Collapsible Definitions & Code Caveats (keeps sidebar scannable, retains 100% provenance) */}
      <details className="rounded border border-slate-800 bg-slate-950/50 px-2 py-1 text-[10px] text-slate-400">
        <summary className="cursor-pointer font-semibold text-slate-300 hover:text-white">
          規範定義與假設 · Definitions &amp; Code Limits (bi / l_pi / 自重)
        </summary>
        <div className="mt-1.5 space-y-1.5 leading-relaxed">
          <p>
            <strong>bi 定義：</strong>單側由腹板面至分配界線之可用幾何寬（內跨取兩腹板面淨距之半，Fig. 5.2a；T 假設對稱、L 另一側為 0；舊檔數值直接作 bi 不自動除二）。
          </p>
          <p>
            <strong>l_pi 近似：</strong>本程式以最長跨 × 支承係數（下限 500 mm）近似零彎矩點間距，未自動驗證 Fig. 5.1 相鄰跨比 2/3–1.5 及懸臂長度限制。
          </p>
          <p>
            <strong>自重分離：</strong>此處 b_eff 僅供抗彎設計與 3D 繪製，不代表實際自重分配寬；實際自重寬請於下方「荷載」欄設定。
          </p>
        </div>
      </details>
    </div>
  );
}
