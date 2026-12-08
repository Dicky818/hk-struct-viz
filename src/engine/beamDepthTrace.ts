import type { BeamInputs, TraceableStep } from '../types/structural';

type DepthInputs = Pick<BeamInputs, 'depthMm' | 'coverMm' | 'linkDia' | 'mainBarDia' | 'compBarDia'>;

/** Preserve the solver's legacy 100 mm floor, but never describe it as physical geometry. */
export function resolveBeamDepthGeometry(inputs: DepthInputs) {
  const { depthMm: h, coverMm: c, linkDia: link, mainBarDia: main, compBarDia: comp } = inputs;
  const tensionCentroid = c + link + main / 2;
  const rawD = h - tensionCentroid;
  const rawDPrime = c + link + comp / 2;
  const d = Number.isFinite(rawD) ? Math.max(rawD, 100) : 100;
  const dPrime = Number.isFinite(rawDPrime) ? rawDPrime : 0;
  const inputsValid = [h, c, link, main, comp].every(Number.isFinite) &&
    h > 0 && c >= 0 && link > 0 && main > 0 && comp > 0;
  const valid = inputsValid && Number.isFinite(rawD) && Number.isFinite(rawDPrime) &&
    rawD >= 100 && rawD < h && rawDPrime > 0 && rawDPrime < rawD;
  return { h, c, link, main, comp, tensionCentroid, rawD, rawDPrime, d, dPrime, valid };
}

export function createBeamDepthTrace(g: ReturnType<typeof resolveBeamDepthGeometry>): TraceableStep {
  // Non-finite imported inputs must be visible, never silently displayed as zero.
  const fmt = (n: number) => Number.isFinite(n) ? String(n) : `\\text{${String(n)}}`;
  const assumptionEn = 'Single-layer idealization: nominal cover c is measured from the concrete face to the OUTSIDE of the enclosing link; bars touch the inside of that link. No bar-layer spacing or area-weighted multilayer centroid is modelled. The solver uses mainBarDia for tension and compBarDia for compression/hanger roles in BOTH zones: sagging (+M) has top compression / bottom tension; hogging (-M) has bottom compression / top tension. Diameters are not swapped by moment sign. This is not verification of an actual multilayer layout, durability/fire cover, bar fit or spacing.';
  const assumptionZh = '單層理想化：名義保護層 c 由混凝土表面量至包圍箍筋之外緣，主筋緊貼箍筋內側；未計算鋼筋層距或多層鋼筋面積加權重心。求解器兩區均按受力角色採用 mainBarDia 作受拉筋、compBarDia 作受壓／架立筋：正彎矩（+M）頂部受壓、底部受拉；負彎矩（−M）底部受壓、頂部受拉；不按彎矩正負交換直徑。並非實際多層配筋、耐久／防火保護層、排筋或間距驗證。';
  const guardEn = g.valid ? '' : ` INVALID / GUARDED DEPTH: inputs must be finite, h > 0, c >= 0, diameters > 0, geometric d >= 100 mm and 0 < d' < geometric d < h. The software adopts d = ${g.d} mm (legacy 100 mm numerical floor; non-finite d falls back to 100) and d' = ${g.dPrime} mm (non-finite d' falls back to 0). These guarded values are NOT validated physical depths; do not use the resulting design until geometry is corrected.`;
  const guardZh = g.valid ? '' : ` 無效／受數值保護之深度：輸入須為有限數值、h > 0、c ≥ 0、直徑 > 0、幾何 d ≥ 100 mm 且 0 < d′ < 幾何 d < h。軟件採用 d = ${g.d} mm（原有 100 mm 數值下限；非有限 d 回退至 100）、d′ = ${g.dPrime} mm（非有限 d′ 回退至 0）；這些保護值並非已驗證實體深度，修正幾何前不可採用設計結果。`;
  return {
    stepId: 'beam.geometry.depth',
    category: 'DETAILING',
    title: '有效深度與鋼筋重心（單層幾何假設）',
    titleEn: 'Effective depth & bar centroids (single-layer geometry assumption)',
    symbol: "d / d'",
    value: `d = ${g.d} / d' = ${g.dPrime}${g.valid ? '' : ' (GUARDED / NOT VALIDATED)'}`,
    unit: 'mm',
    formulaKind: 'geometry-load',
    sourcePages: [4, 28],
    formulaLatex: '\\begin{gathered}a_t=c+\\phi_{link}+\\frac{\\phi_t}{2}\\\\d_{geom}=h-a_t\\\\d^{\\prime}_{geom}=c+\\phi_{link}+\\frac{\\phi_c}{2}\\\\d_{solver}=\\max(d_{geom},100\\text{ mm})\\end{gathered}',
    substitutionLatex: `\\begin{gathered}h=${fmt(g.h)}\\text{ mm},\\ c=${fmt(g.c)}\\text{ mm}\\\\\\phi_{link}=${fmt(g.link)}\\text{ mm}\\\\\\phi_t=${fmt(g.main)}\\text{ mm},\\ \\phi_t/2=${fmt(g.main / 2)}\\text{ mm}\\\\a_t=(${fmt(g.c)})+(${fmt(g.link)})+(${fmt(g.main / 2)})\\\\=${fmt(g.tensionCentroid)}\\text{ mm}\\\\d_{geom}=(${fmt(g.h)})-(${fmt(g.tensionCentroid)})=${fmt(g.rawD)}\\text{ mm}\\\\\\phi_c=${fmt(g.comp)}\\text{ mm},\\ \\phi_c/2=${fmt(g.comp / 2)}\\text{ mm}\\\\d^{\\prime}_{geom}=(${fmt(g.c)})+(${fmt(g.link)})+(${fmt(g.comp / 2)})\\\\=${fmt(g.rawDPrime)}\\text{ mm}\\\\d_{solver}=${fmt(g.d)}\\text{ mm},\\ d^{\\prime}_{solver}=${fmt(g.dPrime)}\\text{ mm}\\end{gathered}`,
    status: g.valid ? 'INFO' : 'FAIL',
    note: `規範定義：Cl. 1.5（印刷第 4 頁）d 為受拉鋼筋有效深度，d′ 為受壓鋼筋有效深度；本截面幾何模型由受壓面量至相應鋼筋重心。Cl. 4.2.4.1(a)（第 28 頁）名義保護層包括箍筋。上式由假定配筋位置推導，並非規範編號公式；100 mm 下限亦非規範要求。${assumptionZh}${guardZh}`,
    noteEn: `Code definitions: Cl. 1.5 (printed p.4) defines d for tension reinforcement and d' for compression reinforcement; this section geometry model measures depth from the compression face to the relevant bar centroid. Cl. 4.2.4.1(a) (p.28) defines nominal cover including links. The subtraction is derived geometry, NOT a numbered code equation; the 100 mm floor is NOT a code requirement. ${assumptionEn}${guardEn}`,
    copSource: {
      codeId: 'BD_CoP_SUC_2013_2020Ed',
      codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
      amendmentStatus: 'Incl. Amendments Feb 2022, Jun 2023 & Apr 2024',
      section: 'Section 1: General / Section 4: Durability',
      clause: 'Cl. 1.5 (symbols); Cl. 4.2.4.1(a) (nominal cover)',
      pdfPage: 18,
      applicabilityGuard: 'Derived single-layer geometry only; d and d\u2032 measured from compression face. No numbered cover-to-depth equation; numerical floor is software-only.',
    },
  };
}
