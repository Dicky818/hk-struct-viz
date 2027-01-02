import type { ColumnInputs, ColumnShearCheckResult, TraceableStep } from '../types/structural';
import { barAreaMm2, evaluateTable63Vc, makeCopRef } from './hkcpMaterials';

export type CircularShearResult = ColumnShearCheckResult & { circularTrace: TraceableStep[] };

/** Circular-only definitions from printed pp.84–85 / PDF pp.98–99.
 * Table 6.3 qualifying minimum links MUST be determined before its size floor.
 * No rectangular M/N exemption and no rectangular (vc+vr) design breakpoint.
 */
export function checkCircularColumnShear(
  inputs: ColumnInputs, N: number, Mx: number, My: number, Vx: number, Vy: number,
  Ag: number, Asc: number, fyv: number,
  supplied?: { Mx_kNm: number; My_kNm: number; sameSection?: boolean },
): CircularShearResult {
  const r = inputs.diameterMm / 2;
  const rs = r - inputs.coverMm - inputs.linkDia - inputs.circBarDia / 2;
  // No station/zone input for links: evaluate the less dense zone, not min spacing.
  const sv = Math.max(inputs.linkSpacingCritMm, inputs.linkSpacingGenMm);
  const AsvProv = 2 * barAreaMm2(inputs.linkDia);
  const valid = [N, Mx, My, Vx, Vy, Ag, Asc, fyv, r, rs, sv, AsvProv, inputs.fcu,
    supplied?.Mx_kNm ?? Mx, supplied?.My_kNm ?? My]
    .every(Number.isFinite) && r > 0 && rs > 0 && rs < r && Ag > 0 && Asc > 0
    && fyv > 0 && sv > 0 && AsvProv > 0 && inputs.fcu > 0;
  const sinAlpha = valid ? 2 * rs / (Math.PI * r) : 0;
  const alpha = Math.asin(sinAlpha);
  const d = valid ? r * (1 + sinAlpha) : 0;
  const bvd = valid ? r * r * (Math.PI / 2 + alpha + sinAlpha * Math.cos(alpha)) : 0;
  // Equivalent width derived consistently from Eq.6.58a and prescribed d.
  const bv = valid ? bvd / d : 0;
  const V = valid ? Math.hypot(Vx, Vy) : 0;
  const v = valid ? V * 1000 / bvd : 0;
  const vmax = Number.isFinite(inputs.fcu) && inputs.fcu > 0 ? Math.min(.8 * Math.sqrt(inputs.fcu), 7) : 0;
  const As = Asc / 2;
  const vr = inputs.fcu <= 40 ? .4 : .4 * Math.pow(Math.min(inputs.fcu, 80) / 40, 2 / 3);
  const minAsv = valid ? vr * bv * sv / (.87 * fyv) : 0;
  const qualifying = valid && AsvProv >= minAsv;
  const t63 = valid
    ? evaluateTable63Vc({ rhoPct: (100 * As) / bvd, dMm: d, fcu: inputs.fcu, hasMinShearLinks: qualifying })
    : null;
  const rho = t63 ? t63.rhoEffPct : 0;
  const fcuEff = t63 ? t63.fcuEff : Math.max(25, Math.min(inputs.fcu, 80));
  const kdRaw = t63 ? t63.depthRaw : 0;
  const kdFloor = qualifying ? 1 : .67;
  const kd = t63 ? t63.depthFactor : kdFloor;
  const vc = t63 ? t63.vcMPa : 0;

  // Eq.6.22 may use verified aligned co-located actions. A biaxial resultant
  // with nonparallel shear/moment planes has no independently established
  // scalar Vh/M here: omit compression credit, bound adverse tension by q=1.
  const sx = supplied?.Mx_kNm ?? Mx;
  const sy = supplied?.My_kNm ?? My;
  const M = Math.hypot(sx, sy);
  const aligned = V === 0 || M === 0 || Math.abs(sx * Vx - sy * Vy) <= 1e-8 * Math.max(1, M * V);
  const unavailable = valid && N !== 0 && V > 0 && (supplied?.sameSection !== true || M === 0 || !aligned);
  const q = N === 0 || V === 0 ? 0 : unavailable ? (N < 0 ? 1 : 0) : Math.min(1, V * inputs.diameterMm / (M * 1000));
  const rawVc = valid ? vc + .6 * N * 1000 / Ag * q : 0;
  const vcUse = Math.max(0, rawVc); // safeguard, not an additional code formula
  const residual = Math.max(0, v - vcUse);
  const spiral = inputs.circLinkType === 'spiral';
  const spiralFactor = valid ? 1 - .225 * sv / r : 0;
  const invalidSpiral = spiral && spiralFactor <= 0;
  const designAsv = valid && residual > 0 && !invalidSpiral
    ? (spiral ? r * sv * residual / (.87 * fyv * spiralFactor) : 2 * r * sv * residual / (.87 * fyv)) : 0;
  // Equality belongs to the more demanding branch; retain nominal minimum
  // in design branch as a conservative detailing policy, NOT a vc+vr threshold.
  const mode = v >= vcUse && v > 0 ? 'DESIGN_LINKS' : v >= .5 * vcUse && v > 0 ? 'NOMINAL_LINKS' : 'LOW_SHEAR';
  const AsvReq = valid && mode !== 'LOW_SHEAR' ? Math.max(minAsv, designAsv) : 0;
  const stressSpacing = residual > 0 ? spiral
    ? AsvProv * .87 * fyv / (r * residual + AsvProv * .87 * fyv * .225 / r)
    : AsvProv * .87 * fyv / (2 * r * residual) : Infinity;
  const minSpacing = mode !== 'LOW_SHEAR' && valid ? AsvProv * .87 * fyv / (vr * bv) : Infinity;
  const svReq = valid ? Math.min(400, .75 * d, stressSpacing, minSpacing) : 0;
  const fail = !valid || invalidSpiral || v > vmax || AsvProv < AsvReq || sv > .75 * d;
  const status = fail ? 'FAIL' : unavailable ? 'WARN' : 'PASS';
  const guard = !valid ? 'Invalid geometry/actions: no capacity credit.' : unavailable
    ? 'Same-section aligned N,V,M not established (or M=0): omit beneficial compression; adverse tension uses q=1 bound. WARN unless failed.'
    : 'Verified co-located aligned ULS actions; magnitudes enter Vh/M. No rectangular compression exemption.';
  const pages = [48, 49, 51, 84, 85];
  const source = (clause: string, page: number, equation?: string, table?: string) =>
    makeCopRef('Section 6 — ULS Circular Columns', clause, page, equation, table, guard);
  const geometry: TraceableStep = {
    stepId: 'col.shear.circular.geometry', category: 'SHEAR', title: '圓柱有效抗剪截面', titleEn: 'Circular effective shear section',
    symbol: 'b_vd / d', value: `${bvd.toFixed(3)} / ${d.toFixed(3)}`, unit: 'mm² / mm', status: valid ? 'INFO' : 'FAIL',
    formulaLatex: String.raw`\sin\alpha=\frac{2r_s}{\pi r};\quad d=r(1+\sin\alpha);\quad b_vd=r^2(\pi/2+\alpha+\sin\alpha\cos\alpha)`,
    substitutionLatex: String.raw`D=${inputs.diameterMm};\ r=${r};\ r_s=${r}-${inputs.coverMm}-${inputs.linkDia}-${inputs.circBarDia}/2=${rs};\ \alpha=${alpha.toFixed(9)};\ d=${d.toFixed(6)};\ b_vd=${bvd.toFixed(6)};\ b_{v,eq}=b_vd/d=${bv.toFixed(6)};\ A_g=${Ag.toFixed(6)};\ A_{sc}=${Asc.toFixed(6)}`,
    note: '圓柱 Eq.6.58a；bv,eq=bvd/d 為配合既定有效深度的推導寬度，不用直徑取代。',
    noteEn: 'Eq.6.58a circular definitions; equivalent bv=bvd/d is a derived width, not D. Dimensions mm, areas mm².',
    copSource: source('Cl. 6.2.1.4(e)(iii)(1)', 98, 'Eq. 6.58a', 'Fig. 6.18a, printed p.85 / PDF p.99'), sourcePages: [84, 85],
  };
  const concrete: TraceableStep = {
    stepId: 'col.shear.circular.concrete', category: 'SHEAR', title: '先檢核最小箍筋，再求圓柱 vc', titleEn: 'Qualify minimum links before circular vc',
    symbol: 'v_c', value: vc, unit: 'MPa', status: valid ? 'INFO' : 'FAIL',
    formulaLatex: String.raw`A_s=A_{sc}/2;\quad A_{sv,min}=v_r b_{v,eq}s_v/(0.87f_{yv});\quad v_c=\frac{0.79}{1.25}\rho^{1/3}k_d k_f`,
    substitutionLatex: String.raw`A_s=${As.toFixed(6)};\rho=\min(3,\max(0.15,100A_s/(b_vd)))=${rho.toFixed(6)};\ f_{cu,eff}=${fcuEff};\ k_f=(${fcuEff}/25)^{1/3};\ v_r=${vr.toFixed(6)};\ s_v=\max(${inputs.linkSpacingCritMm},${inputs.linkSpacingGenMm})=${sv};\ A_{sv,prov}=${AsvProv.toFixed(6)};\ A_{sv,min}=${minAsv.toFixed(6)};\ k_{d,raw}=${kdRaw.toFixed(6)};\ k_{d,floor}=${kdFloor};\ k_d=${kd.toFixed(6)};\ v_c=${vc.toFixed(6)}`,
    note: `fcu 上限80；${qualifying ? '實配符合最小箍筋，尺寸下限1' : '實配不符合最小箍筋，尺寸下限0.67'}。`,
    noteEn: 'Table6.3 Note3 cap C80 (not C40). Size floor 1 only with qualifying Table6.2 minimum links, otherwise .67. rho<=.15 uses first table row; maximum 3. Longitudinal steel continuation/anchorage >=d assumed, not verified. vr is minimum-link quantity, NOT added to the circular design breakpoint.',
    copSource: source('Cl. 6.2.1.4(e)(iii)(2)–(3); Cl. 6.1.2.5(c)', 63, undefined, 'Table 6.3 Notes 1–3; Table 6.2 Note 2, printed pp.48–49 / PDF pp.62–63'), sourcePages: [48, 49, 85],
  };
  const axial: TraceableStep = {
    stepId: 'col.shear.circular.axial', category: 'SHEAR', title: '同截面軸力修正適用性', titleEn: 'Same-section axial correction guard',
    symbol: "v_c'", value: vcUse, unit: 'MPa', status: valid ? unavailable ? 'WARN' : 'INFO' : 'FAIL',
    formulaLatex: String.raw`v_c'=v_c+0.6(N/A_g)q;\quad q=\min(1,|V|D/|M|);\quad v_{c,use}'=\max(0,v_c')`,
    substitutionLatex: String.raw`N=${N};\ M_x=${sx};\ M_y=${sy};\ V_x=${Vx};\ V_y=${Vy};\ |V|=${V.toFixed(6)};\ |M|=${M.toFixed(6)};\ q_{used}=${q.toFixed(6)};\ v_c'=${vc.toFixed(6)}+0.6\frac{(${N})1000}{${Ag.toFixed(6)}}(${q.toFixed(6)})=${rawVc.toFixed(6)}\to${vcUse.toFixed(6)}`,
    note: guard, noteEn: `${guard} N/V kN; M kNm. Eq.6.23 conditional pre-ULS crack avoidance NOT applied; no crack-control input. Nonparallel biaxial resultant enhancement NOT verified, so no beneficial credit.`,
    copSource: source('Cl. 6.2.1.4(e)(i); Cl. 6.1.2.5(k)', 65, 'Eq. 6.22', 'printed p.51 / PDF p.65'), sourcePages: [51, 84],
  };
  const links: TraceableStep = {
    stepId: 'col.shear.circular.links', category: 'SHEAR', title: '圓柱剪力需求 → 箍筋 → 判定', titleEn: 'Circular shear demand → links → status',
    symbol: 'v / v_c\u2032', value: `${v.toFixed(6)} / ${vcUse.toFixed(6)}`, unit: 'MPa', status,
    formulaLatex: spiral ? String.raw`v=|V|/(b_vd)\le\min(0.8\sqrt{f_{cu}},7);\quad A_{sv,design}\ge\frac{rs_v(v-v_c')}{0.87f_{yv}(1-0.225s_v/r)}` : String.raw`v=|V|/(b_vd)\le\min(0.8\sqrt{f_{cu}},7);\quad A_{sv,design}\ge\frac{2rs_v(v-v_c')}{0.87f_{yv}}`,
    substitutionLatex: String.raw`v=\frac{(${V.toFixed(6)})\times1000}{${bvd.toFixed(6)}}=${v.toFixed(6)};\ v_{max}=${vmax.toFixed(6)};\ 0.5v_c'=${(.5 * vcUse).toFixed(6)};\ v_c'=${vcUse.toFixed(6)};\ \text{${mode}};\ v-v_c'=${residual.toFixed(6)};\ s_v=${sv};\ f_{yv}=${fyv};\ k_{spiral}=${spiralFactor.toFixed(6)};\ A_{sv,design}=\frac{${spiral ? '' : '2'}(${r})(${sv})(${residual.toFixed(6)})}{0.87(${fyv})${spiral ? `(${spiralFactor.toFixed(6)})` : ''}}=${designAsv.toFixed(6)};\ A_{sv,req}=\max(A_{sv,min},A_{sv,design})=${AsvReq.toFixed(6)};\ A_{sv,prov}=${AsvProv.toFixed(6)};\ s_{v,max}=${svReq.toFixed(6)};\ \text{${status}}`,
    note: 'vc（有適用軸力修正時 vc′）是圓柱設計箍筋分界，不是 vc+vr。實配 Asv 為箍筋兩切面。最小箍筋於設計分支保留為保守配筋策略；低剪力分支不强加此最小面積。',
    noteEn: `${guard} Circular breakpoint is vc (corrected vc' if justified), NOT vc+vr. Asv=twice link cross-section. Use max zone spacing; <=.75d shear spacing plus separate column detailing. Conservative policy retains nominal minimum in DESIGN_LINKS. Invalid spiral denominator is FAIL, never clamped. This shear result is NOT flexural or whole-column verification.`,
    copSource: source('Cl. 6.2.1.4(e)(iii)(2), (iv); Cl. 6.1.2.5(a), (d), (k)', 99, spiral ? 'Eq. 6.58c; Eq. 6.19' : 'Eq. 6.58b; Eq. 6.19', 'printed pp.84–85 / PDF pp.98–99'), sourcePages: pages,
  };
  return { V_design_kN: V, v_MPa: v, v_max_MPa: vmax, vc_MPa: vc, vcEnhanced_MPa: vcUse,
    exemptRectCheck: false, bvd_mm2: bvd, d_eff_mm: d, alphaRad: alpha,
    AsvReq_mm2: AsvReq, AsvProv_mm2: AsvProv, svReq_mm: svReq, status,
    circularTrace: [geometry, concrete, axial, links] };
}
