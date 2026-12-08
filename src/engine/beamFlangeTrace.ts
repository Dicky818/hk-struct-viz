import type { BeamSectionType } from '../types/structural';

export interface FlangeGeometryTrace {
  beffMm: number;
  lpiMm: number;
  beffEachSideMm: number;
  biMm: number;
  candidatesMm: [number, number, number];
  autoBeffMm: number;
  geometryCapMm: number;
  sideCount: number;
  lpiFactor: number;
}

const n = (value: number) => Number(value.toFixed(2)).toString();

/** Display only: preserves the solver's legacy b_i and lpi approximations. */
export function buildBeamFlangeTrace(params: {
  geometry: FlangeGeometryTrace;
  sectionType: BeamSectionType;
  bwMm: number;
  manual: boolean;
  manualInputMm: number;
  maxSpanM: number;
}) {
  const { geometry: g, sectionType, bwMm: bw, manual, manualInputMm, maxSpanM } = params;
  const [a, c, bi] = g.candidatesMm;
  const governing = ['0.2 b_i + 0.1 l_{pi}', '0.2 l_{pi}', 'b_i']
    .filter((_, i) => g.candidatesMm[i] === g.beffEachSideMm).join(' = ');
  const side = sectionType === 't-beam'
    ? `b_{eff,1}=b_{eff,2}=${n(g.beffEachSideMm)}`
    : `b_{eff,1}=${n(g.beffEachSideMm)},\\quad b_{eff,2}=0`;
  const comparisonLatex = `\\begin{gathered}b_i=${n(bi)}\\text{ mm},\\quad b_w=${n(bw)}\\text{ mm}\\\\l_{pi}\\;(l_0\\text{ here})\\\\=\\max(500,${n(g.lpiFactor)}\\times ${n(maxSpanM * 1000)})=${n(g.lpiMm)}\\text{ mm}\\\\0.2b_i+0.1l_{pi}\\\\=0.2\\times${n(bi)}+0.1\\times${n(g.lpiMm)}\\\\=${n(a)}\\text{ mm}\\\\0.2l_{pi}=0.2\\times${n(g.lpiMm)}=${n(c)}\\text{ mm}\\\\b_i=${n(bi)}\\text{ mm}\\\\b_{eff,i}=\\min(${n(a)},${n(c)},${n(bi)})=${n(g.beffEachSideMm)}\\text{ mm}\\\\\\text{Governing: }${governing}\\\\${side}\\text{ mm}\\\\b=b_w+${g.sideCount}b_i\\\\=${n(bw)}+${g.sideCount}\\times${n(bi)}=${n(g.geometryCapMm)}\\text{ mm}\\\\b_{eff,auto}\\\\=\\min(${n(bw)}+${g.sideCount}\\times${n(g.beffEachSideMm)},${n(g.geometryCapMm)})=${n(g.autoBeffMm)}\\text{ mm}\\end{gathered}`;
  const threshold = 0.1 * g.lpiMm;
  // Manual effective side allocation is not supplied. Never invent it from an override.
  const shearEn = manual
    ? `Automatic comparison: b_eff,i = ${n(g.beffEachSideMm)} ${g.beffEachSideMm > threshold ? '>' : '≤'} 0.1 l_pi = ${n(threshold)} mm. Manual side allocation is unspecified; assess each actual effective side. Interface shear / transverse reinforcement is NOT CHECKED.`
    : `Note 1(a): b_eff,i = ${n(g.beffEachSideMm)} ${g.beffEachSideMm > threshold ? '>' : '≤'} 0.1 l_pi = ${n(threshold)} mm; ${g.beffEachSideMm > threshold ? 'interface shear check and transverse reinforcement REQUIRED (Eq. 5.3a–5.3c, pp. 37–38)' : 'the width does not trigger the additional interface shear check under this note; other reinforcement requirements remain'}. Interface shear / transverse reinforcement is NOT CHECKED.`;
  const mappingEn = `b_i is AVAILABLE GEOMETRIC width on one side from the web face to the allocation boundary (Fig. 5.2a), not b_eff,i and not beam centre spacing. For an interior bay, b_i = half the clear gap between adjacent web faces. For an L beam the absent side is zero. On the active side, an adjacent-web bay still uses half the clear inter-web gap; only a real free slab edge limits b_i to the available web-face-to-edge width. This app preserves the legacy slabClearDistMm numeric value DIRECTLY as b_i (no automatic halving). Symmetric T assumes b_1 = b_2; unequal sides are not supported. b = ${n(g.geometryCapMm)} mm is the modeled geometry cap implied by Fig. 5.2a / Eq. 5.3 (≤ b is NOT printed in Eq. 5.1), not a verified physical / allocated self-weight width.`;
  const lpiEn = `Official notation l_pi (called l_0 here) means distance between zero-moment points. Actual app source: maximum entered span ${n(maxSpanM)} m × legacy factor ${n(g.lpiFactor)}, with a software floor of 500 mm; NOT extracted from the moment diagram. Legacy factors: pin/roller single span 1.0, one fixed end 0.85, two fixed ends 0.7, two spans 0.85, ≥3 spans 0.7, isolated cantilever 0.15. Fig. 5.1 gives end-span 0.85 l_1, interior-span 0.7 l_2, support-region 0.15(l_1+l_2), and end/cantilever-region 0.15 l_2+l_3; adjacent-span ratio 2/3–1.5 and l_3 < 0.5 of adjacent span. The app does not implement all those regions or validate these limits; especially its isolated-cantilever factor is not the figure's cantilever expression. Treat as an approximation, not exact code-derived l_pi. Cl. 5.2.1.2(a), Note 1(f) (p. 39) permits constant span-section width for structural analysis where great accuracy is not required; this is not validation of these factors.`;
  const manualEn = manual
    ? `MANUAL OVERRIDE: entered total b_eff = ${Number.isFinite(manualInputMm) ? n(manualInputMm) : 'invalid'} mm; used ${n(g.beffMm)} mm after existing finite / ≥ b_w guard. Eq. 5.1–5.3 below is an AUTOMATIC COMPARISON ONLY, not the source or approval of the override. ${g.beffMm > g.geometryCapMm ? 'WARNING: override exceeds modeled b; verify geometry / compliance (not automatically capped to preserve legacy behavior).' : 'Override is not proof of code compliance.'} `
    : '';
  return {
    formulaLatex: manual
      ? 'b_{eff,used}=\\max(b_w,b_{eff,input})\\quad\\text{(manual software guard)}'
      : '\\begin{gathered}b_{eff}=b_w+\\sum_{i=1}^{2}b_{eff,i}\\quad\\text{(Eq. 5.1)}\\\\b_{eff,i}=\\min(0.2b_i+0.1l_{pi},\\ 0.2l_{pi},\\ b_i)\\\\b_{eff}\\le b\\quad\\text{(implied geometry cap)}\\end{gathered}',
    substitutionLatex: manual
      ? `\\begin{gathered}b_{eff,used}=${n(g.beffMm)}\\text{ mm (MANUAL)}\\\\\\text{Automatic comparison only:}\\\\${comparisonLatex}\\end{gathered}`
      : comparisonLatex,
    noteEn: `${manualEn}${mappingEn} ${lpiEn} ${shearEn}`,
    note: `b_i 為單側可用幾何寬，b_eff,i 為其有效部分；內跨取兩腹板面間淨距的一半，L 梁有效側如有鄰梁仍取淨距一半，只有真實板自由邊才取腹板面至板邊可用寬。保留舊輸入直接作 b_i，不自動除二。T 梁假設兩側相同，L 梁另一側為零；b 為模型幾何上限，非自重寬。l_pi（此處 l_0）取最長跨 × 舊係數、下限 500 mm，並非彎矩圖零點實測距離；Fig. 5.1 適用限制未自動驗證。${manual ? '手動值為覆蓋輸入；公式計算僅作比較，不證明覆蓋值符合規範。實際單側分配未指定。' : `Note 1(a)：${n(g.beffEachSideMm)} ${g.beffEachSideMm > threshold ? '>' : '≤'} ${n(threshold)} mm${g.beffEachSideMm > threshold ? '，須檢核翼緣／腹板界面剪力及配置橫向鋼筋' : '，未觸發此附加檢核條件'}。`}界面剪力及橫向配筋尚未檢核。`,
    needsReview: manual || g.beffEachSideMm > threshold,
  };
}
