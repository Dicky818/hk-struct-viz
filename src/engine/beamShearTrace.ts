import type { TraceableStep } from '../types/structural';

/** Table 6.3, printed p.49 / official PDF p.63. This beam solver always
 * supplies structural minimum links; the no-shear-reinforcement 0.67 floor
 * is NOT its model. As must be continuous/anchored under Cl.6.1.2.5(c). */
export function resolveBeamConcreteShear(params: { bv: number; d: number; As_prov: number; fcu: number }) {
  const { bv, d, As_prov, fcu } = params;
  const rhoRaw = 100 * As_prov / (bv * d);
  const rho = Math.min(Math.max(rhoRaw, 0.15), 3);
  const sizeRaw = Math.pow(400 / d, 0.25);
  const sizeFactor = Math.max(sizeRaw, 1);
  // Note 3: the official 2020 Edition says 80, not 40 N/mm².
  // For grades <=25 no strength enhancement is permitted.
  const fcuForVc = Math.min(Math.max(fcu, 25), 80);
  const strengthFactor = Math.pow(fcuForVc / 25, 1 / 3);
  const vc_MPa = (0.79 / 1.25) * Math.pow(rho, 1 / 3) * sizeFactor * strengthFactor;
  return { rhoRaw, rho, sizeRaw, sizeFactor, fcuForVc, strengthFactor, vc_MPa };
}

export function createBeamConcreteShearTrace(params: {
  bv: number; d: number; As_prov: number; fcu: number;
}): TraceableStep {
  const g = resolveBeamConcreteShear(params);
  const fmt = (v: number) => Number(v.toPrecision(12)).toString();
  return {
    stepId: 'beam.shear.concrete', category: 'SHEAR',
    title: '混凝土抗剪：Table 6.3 守衛與代入',
    titleEn: 'Concrete shear: Table 6.3 guards & substitution',
    symbol: 'v_c', value: g.vc_MPa, unit: 'N/mm²',
    sourcePages: [49],
    formulaLatex: String.raw`v_c=\frac{0.79}{1.25}\left(\frac{100A_s}{b_vd}\right)^{1/3}\left(\frac{400}{d}\right)^{1/4}\left(\frac{f_{cu,vc}}{25}\right)^{1/3}`,
    substitutionLatex: `v_c=(0.79/1.25)(${fmt(g.rho)})^{1/3}(${fmt(g.sizeFactor)})(${fmt(g.strengthFactor)})=${fmt(g.vc_MPa)}\\mathrm{N/mm^2}`,
    workingGroups: [
      { id: 'beam.shear.concrete.inputs', title: '① 輸入與連續受拉筋 Input & continuous tension steel',
        note: 'As uses the engine provided tension steel; continuation ≥d and support anchorage are assumptions, not checked detailing. As 採引擎實配受拉筋；延伸≥d及支座錨固須另行核實。',
        lines: [`A_s=${fmt(params.As_prov)}\\mathrm{mm^2},\\quad b_v=${params.bv}\\mathrm{mm},\\quad d=${params.d}\\mathrm{mm},\\quad f_{cu}=${params.fcu}\\mathrm{N/mm^2}`] },
      { id: 'beam.shear.concrete.guards', title: '② Table 6.3 候選、上限與控制項 Candidates & guards',
        note: 'Table ≤0.15 row is retained as the software lower-row convention; Note 2 caps ρ at 3. Size floor 1 requires qualifying minimum links (provided by this beam model), not the no-links 0.67 branch. 表內≤0.15列保留為軟件下限慣例；有最小箍筋才採尺寸係數下限1。',
        lines: [
          `\\rho_{raw}=100(${fmt(params.As_prov)})/(${params.bv}(${params.d}))=${fmt(g.rhoRaw)}`,
          `\\rho=\\min(\\max(${fmt(g.rhoRaw)},0.15),3)=${fmt(g.rho)}`,
          `F_{d,raw}=(400/${params.d})^{1/4}=${fmt(g.sizeRaw)},\\quad F_d=\\max(${fmt(g.sizeRaw)},1)=${fmt(g.sizeFactor)}`,
          `f_{cu,vc}=\\min(\\max(${params.fcu},25),80)=${fmt(g.fcuForVc)}\\mathrm{N/mm^2}`,
          `F_f=(${fmt(g.fcuForVc)}/25)^{1/3}=${fmt(g.strengthFactor)}`,
        ] },
      { id: 'beam.shear.concrete.result', title: '③ 規範代入與結果 Code substitution & result',
        lines: [`v_c=(0.79/1.25)(${fmt(g.rho)})^{1/3}(${fmt(g.sizeFactor)})(${fmt(g.strengthFactor)})=${fmt(g.vc_MPa)}\\mathrm{N/mm^2}`] },
    ],
    status: 'INFO',
    note: '規範強度乘數上限為80，並非40 N/mm²。此步先決定有效As、尺寸及強度守衛，再計vc，最後才於下一步判別箍筋。未核實錨固、截斷及橫向箍腳間距，不代表整體設計通過。',
    noteEn: 'Official strength multiplier cap is 80, not 40 N/mm². Resolve As, depth and strength guards before vc and link classification. Anchorage, curtailment and transverse leg spacing remain unverified; not a whole-design approval.',
    copSource: { codeId: 'BD_CoP_SUC_2013_2020Ed', codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
      amendmentStatus: 'Feb 2022 / Jun 2023 / Apr 2024 reviewed; no change to Table 6.3 Notes 2–3',
      section: 'Section 6: Ultimate Limit States', clause: 'Cl. 6.1.2.5(c)-(d)',
      tableOrFigure: 'Table 6.3 Notes 1–3 (printed p.49)', pdfPage: 63,
      applicabilityGuard: 'As continues ≥d / anchorage assumed. Minimum-link branch: depth factor ≥1; fcu enhancement only above 25 and capped at 80. Table lower-row convention retained.' },
  };
}
