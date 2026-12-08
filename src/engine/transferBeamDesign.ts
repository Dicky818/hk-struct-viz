import type {
  BeamInputs,
  CopSourceRef,
  TraceableStep,
  TransferBeamResult,
} from '../types/structural';

const HKCP_2024_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf';
const HKCP_2020_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';

function makeTransferCopRef(
  section: string,
  clause: string,
  pdfPage: number,
  equationNo?: string,
  tableOrFigure?: string,
  isApr2024Amend = false,
  applicabilityGuard?: string
): CopSourceRef {
  return {
    codeId: isApr2024Amend ? 'HK-BD-COP-CONC-2013-A2024' : 'HK-BD-COP-CONC-2013',
    codeTitle: isApr2024Amend
      ? 'Code of Practice for Structural Use of Concrete 2013 (Apr 2024 Amendment)'
      : 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
    amendmentStatus: isApr2024Amend
      ? 'April 2024 Amendment (Cl. 6.9 Strut-and-Tie System)'
      : '2020 Ed. + Feb 2022 / Jun 2023 / Apr 2024 Amend.',
    section,
    clause,
    equationNo,
    tableOrFigure,
    pdfPage,
    pdfUrl: isApr2024Amend ? HKCP_2024_URL : HKCP_2020_URL,
    applicabilityGuard,
  };
}

export interface TransferBeamAnalysisParams {
  inputs: BeamInputs;
  totalLengthM: number;
  governingSpanM: number;
  pointLoadPosClampedM: number;
  d_mm: number;
  effectiveFy: 500 | 250;
  effectiveFyv: 500 | 250;
  Pd_kN: number;
  wd_kNm: number;
  maxSagging_kNm: number;
  maxShear_kN: number;
  reactions_kN: number[];
  As_prov_bottom_mm2: number;
  vc_base_MPa: number;
  v_max_MPa: number;
  linkSpacing_mm: number;
}

export interface TransferBeamEvaluation {
  result: TransferBeamResult;
  steps: TraceableStep[];
  warnings: string[];
  warningsEn: string[];
}

/**
 * Hong Kong BD CoP for Structural Use of Concrete 2013 (2020 Ed. + Jun 2023 & Apr 2024 Amendments)
 * Transfer Beam Engine — Cl. 5.5, Cl. 5.2.1.1(a), Cl. 6.1.2.1(a), Cl. 6.1.2.5(g)–(h),
 * Cl. 6.9 Strut-and-Tie System (Eq. 6.74 – 6.81), and Cl. 9.9.1.3(b) Ductility.
 */
export function evaluateTransferBeam(params: TransferBeamAnalysisParams): TransferBeamEvaluation {
  const {
    inputs,
    governingSpanM,
    pointLoadPosClampedM,
    d_mm,
    effectiveFy,
    Pd_kN,
    wd_kNm,
    maxSagging_kNm,
    maxShear_kN,
    reactions_kN,
    As_prov_bottom_mm2,
    vc_base_MPa,
    v_max_MPa,
    linkSpacing_mm,
  } = params;

  const b = Math.max(inputs.widthMm, 200);
  const h = Math.max(inputs.depthMm, 400);
  const fcu = inputs.fcu;
  const cxUp = Math.max(inputs.transferColWidthMm ?? 900, 250);
  const cyUp = Math.max(inputs.transferColDepthMm ?? Math.min(b, 900), 250);
  const wsSup = Math.max(inputs.supportColWidthMm ?? 1000, 300);
  const webBarDia = inputs.transferWebBarDia ?? 20;
  const webSpacing = Math.max(inputs.transferWebSpacingMm ?? 200, 75);
  const storeyBelowM = Math.max(inputs.transferStoreyHeightBelowM ?? 5.5, 2.5);

  const L_mm = governingSpanM * 1000;
  const clearSpanMm = Math.max(L_mm - wsSup, 500);
  const l0OverH = clearSpanMm / h;
  const deepBeamLimit = inputs.supportType === 'continuous' ? 2.5 : 2.0;

  // Locate point load within governing span (for continuous beam, clamp locally within governing span)
  const xpMm = Math.min(Math.max(pointLoadPosClampedM * 1000, wsSup * 0.5 + 100), L_mm - wsSup * 0.5 - 100);
  const avLeftMm = Math.max(100, xpMm - wsSup / 2 - cxUp / 2);
  const avRightMm = Math.max(100, L_mm - xpMm - wsSup / 2 - cxUp / 2);
  const avMinMm = Math.min(avLeftMm, avRightMm);
  const avOverD = avMinMm / Math.max(d_mm, 1);

  const isDeepBeam = l0OverH <= deepBeamLimit || avOverD <= 2.0;
  const regime: TransferBeamResult['regime'] = isDeepBeam ? 'DEEP_BEAM_STM' : 'FLEXURAL_TRANSFER';

  // Cl. 6.9.2 Strut-and-Tie truss geometry
  const zStmMm = Math.min(0.85 * d_mm, 0.72 * L_mm);
  const thetaLeftDeg = (Math.atan2(zStmMm, Math.max(xpMm, 150)) * 180) / Math.PI;
  const thetaRightDeg = (Math.atan2(zStmMm, Math.max(L_mm - xpMm, 150)) * 180) / Math.PI;
  const thetaMinDeg = Math.min(thetaLeftDeg, thetaRightDeg);
  const thetaMaxDeg = Math.max(thetaLeftDeg, thetaRightDeg);
  const thetaGoverningDeg = thetaMinDeg < 25 ? thetaMinDeg : thetaMaxDeg > 60 ? thetaMaxDeg : thetaMinDeg;
  const thetaWithin25To60 = thetaMinDeg >= 25 && thetaMaxDeg <= 60;

  // Static equilibrium reactions for the direct STM truss
  const R_left_kN =
    reactions_kN.length >= 2 && inputs.supportType === 'simply-supported'
      ? Math.max(Math.abs(reactions_kN[0]), 0.001)
      : Math.max((Pd_kN * (L_mm - xpMm)) / L_mm + (wd_kNm * governingSpanM) / 2, 0.001);
  const R_right_kN =
    reactions_kN.length >= 2 && inputs.supportType === 'simply-supported'
      ? Math.max(Math.abs(reactions_kN[reactions_kN.length - 1]), 0.001)
      : Math.max((Pd_kN * xpMm) / L_mm + (wd_kNm * governingSpanM) / 2, 0.001);

  const sinL = Math.max(Math.sin((thetaLeftDeg * Math.PI) / 180), 0.15);
  const sinR = Math.max(Math.sin((thetaRightDeg * Math.PI) / 180), 0.15);
  const Cs_left_kN = R_left_kN / sinL;
  const Cs_right_kN = R_right_kN / sinR;
  const Cs_max_kN = Math.max(Cs_left_kN, Cs_right_kN);

  // Governing STM bottom tension tie force (equilibrium M / z_stm, floored by direct truss R_col / tan(theta))
  const directColTieKN = (Pd_kN * xpMm * (L_mm - xpMm)) / (L_mm * Math.max(zStmMm, 1));
  const momentTieKN = (Math.max(maxSagging_kNm, 0) * 1000) / Math.max(zStmMm, 1);
  const T_tie_kN = Math.max(momentTieKN, directColTieKN);

  // Cl. 6.9.3.4 Eq. 6.81: F_tie = 0.87 * fy * As
  const As_tie_req_mm2 = (T_tie_kN * 1000) / (0.87 * effectiveFy);
  const tieUtilRatio = As_prov_bottom_mm2 > 0 ? As_tie_req_mm2 / As_prov_bottom_mm2 : 99;

  // Cl. 6.9.3.1 - 6.9.3.3 concrete strut, nodal & bearing design strengths (conservative m = 1.0)
  const confinementFactorM = 1.0;
  const fceStrutMPa = 0.32 * confinementFactorM * fcu; // Eq. 6.74
  const fceNodeCCC_MPa = 0.45 * confinementFactorM * fcu; // Eq. 6.75
  const fceNodeCCT_MPa = 0.4 * confinementFactorM * fcu; // Eq. 6.76
  const fcbBedded_MPa = 0.4 * confinementFactorM * fcu; // Eq. 6.79

  // Nodal tie zone height wt = 2 * (h - d) bounded to practical multi-layer anchorage zone
  const wtNodeMm = Math.min(Math.max(2 * (h - d_mm), 120), 0.25 * h);
  const govThetaRad =
    Cs_left_kN >= Cs_right_kN
      ? (thetaLeftDeg * Math.PI) / 180
      : (thetaRightDeg * Math.PI) / 180;
  const wStrutMm = wsSup * Math.sin(govThetaRad) + wtNodeMm * Math.cos(govThetaRad);
  const sigmaStrutMPa = (Cs_max_kN * 1000) / (b * Math.max(wStrutMm, 1));
  const strutUtilRatio = sigmaStrutMPa / Math.max(fceStrutMPa, 0.1);

  // Top bearing / C-C-C node under upper transferred column
  const effTopBearingWidthMm = Math.min(cyUp, b);
  const sigmaNodeTopCCC_MPa = (Math.max(Pd_kN, 0) * 1000) / (cxUp * effTopBearingWidthMm);
  const topBearingLimitMPa = Math.min(fceNodeCCC_MPa, fcbBedded_MPa); // Eq. 6.79 monolithic bearing governs at 0.40 fcu
  const topBearingUtilRatio = sigmaNodeTopCCC_MPa / Math.max(topBearingLimitMPa, 0.1);

  // Support C-C-T node bearing over lower podium column
  const maxSupportReactionKN = Math.max(R_left_kN, R_right_kN);
  const sigmaNodeSupCCT_MPa = (maxSupportReactionKN * 1000) / (wsSup * b);
  const supBearingUtilRatio = sigmaNodeSupCCT_MPa / Math.max(fceNodeCCT_MPa, 0.1);

  // Cl. 6.1.2.5(g) Enhanced shear near supports when a_v < 2d
  const shortShearSpanApplicable = avMinMm < 2 * d_mm;
  const vcEnhancedMPa = shortShearSpanApplicable
    ? Math.min(vc_base_MPa * ((2 * d_mm) / avMinMm), v_max_MPa)
    : vc_base_MPa;
  const vSupportMPa = (Math.max(maxShear_kN, maxSupportReactionKN) * 1000) / (b * d_mm);
  const vMaxEq619MPa = v_max_MPa;

  // Cl. 6.9.3.5 Orthogonal web reinforcement >= 0.25%
  const webBarAreaMm2 = (Math.PI * webBarDia * webBarDia) / 4;
  // Two faces across beam width b: (2 * A_bar) / (b * s_web) * 100%
  const webRhoProvidedPct = ((2 * webBarAreaMm2) / (b * webSpacing)) * 100;
  const webRhoMinPct = 0.25;
  const webSteelOk = webRhoProvidedPct >= webRhoMinPct - 1e-6;

  // Cl. 9.9.1.3(b) Ductility link spacing & Cl. 5.5(g) lateral drift limit
  const ductilityMaxLinkSpacingMm = Math.min(150, 8 * inputs.mainBarDia);
  const lateralDriftLimitMm = (storeyBelowM * 1000) / 700;

  // Fail-closed status evaluation
  const warnings: string[] = [];
  const warningsEn: string[] = [];

  const failFlags: boolean[] = [
    tieUtilRatio > 1.0 + 1e-6,
    strutUtilRatio > 1.0 + 1e-6,
    topBearingUtilRatio > 1.0 + 1e-6,
    supBearingUtilRatio > 1.0 + 1e-6,
    vSupportMPa > vMaxEq619MPa + 1e-6,
    !webSteelOk,
    !thetaWithin25To60 && isDeepBeam,
  ];
  const warnFlags: boolean[] = [
    !thetaWithin25To60 && !isDeepBeam,
    linkSpacing_mm > ductilityMaxLinkSpacingMm,
    cyUp > b,
    Pd_kN < 100,
  ];

  let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
  if (failFlags.some(Boolean)) {
    status = 'FAIL';
  } else if (warnFlags.some(Boolean)) {
    status = 'WARN';
  }

  if (tieUtilRatio > 1.0) {
    warnings.push(
      `轉換梁壓拉桿底部拉桿鋼筋不足：實配 As,prov = ${As_prov_bottom_mm2.toFixed(0)} mm² < STM 需求 As,tie = ${As_tie_req_mm2.toFixed(0)} mm²（Cl. 6.9.3.4 Eq. 6.81）。請增加底筋支數或直徑，並確保錨固延伸至支座節點外（Fig. 6.25）。`
    );
    warningsEn.push(
      `Transfer beam STM tie steel insufficient: As,prov = ${As_prov_bottom_mm2.toFixed(0)} mm2 < As,tie = ${As_tie_req_mm2.toFixed(0)} mm2 (Cl. 6.9.3.4 Eq. 6.81). Increase bottom bars and anchor beyond support node (Fig. 6.25).`
    );
  }
  if (strutUtilRatio > 1.0) {
    warnings.push(
      `轉換梁斜壓桿混凝土壓應力超限：σ_strut = ${sigmaStrutMPa.toFixed(2)} MPa > f_ce = 0.32 m f_cu = ${fceStrutMPa.toFixed(2)} MPa（Cl. 6.9.3.1 Eq. 6.74）。請加寬梁寬 bw、提高混凝土等級或加寬支座柱寬 ws。`
    );
    warningsEn.push(
      `Transfer beam diagonal strut stress exceeds Cl. 6.9.3.1 Eq. 6.74 limit: ${sigmaStrutMPa.toFixed(2)} > ${fceStrutMPa.toFixed(2)} MPa. Increase web width bw, concrete grade, or support column width ws.`
    );
  }
  if (topBearingUtilRatio > 1.0) {
    warnings.push(
      `上層轉換柱底承壓應力超限：σ_b,top = ${sigmaNodeTopCCC_MPa.toFixed(2)} MPa > f_cb = 0.40 m f_cu = ${fcbBedded_MPa.toFixed(2)} MPa（Cl. 6.9.3.3 Eq. 6.79）。請加大上層柱截面或提高轉換梁混凝土等級。`
    );
    warningsEn.push(
      `Upper transferred column bearing stress exceeds Cl. 6.9.3.3 Eq. 6.79: ${sigmaNodeTopCCC_MPa.toFixed(2)} > ${fcbBedded_MPa.toFixed(2)} MPa.`
    );
  }
  if (supBearingUtilRatio > 1.0) {
    warnings.push(
      `支座 C-C-T 節點壓應力超限：σ_sup = ${sigmaNodeSupCCT_MPa.toFixed(2)} MPa > f_ce = 0.40 m f_cu = ${fceNodeCCT_MPa.toFixed(2)} MPa（Cl. 6.9.3.2 Eq. 6.76）。`
    );
    warningsEn.push(
      `Support C-C-T node stress exceeds Cl. 6.9.3.2 Eq. 6.76: ${sigmaNodeSupCCT_MPa.toFixed(2)} > ${fceNodeCCT_MPa.toFixed(2)} MPa.`
    );
  }
  if (!thetaWithin25To60) {
    warnings.push(
      `轉換梁斜壓桿傾角 θ = ${thetaLeftDeg.toFixed(1)}° / ${thetaRightDeg.toFixed(1)}° 超出屋宇署 Cl. 6.9.2（2024 年 4 月修訂）規定範圍 25° ≤ θ ≤ 60°。請調整梁高 h 或轉換柱偏心位置。`
    );
    warningsEn.push(
      `Strut angle theta = ${thetaLeftDeg.toFixed(1)} / ${thetaRightDeg.toFixed(1)} deg violates HK BD Cl. 6.9.2 (Apr 2024 Amend.) range 25 <= theta <= 60 deg.`
    );
  }
  if (!webSteelOk) {
    warnings.push(
      `轉換梁腹板正交腰筋率不足：ρ_web = ${webRhoProvidedPct.toFixed(3)}% < 0.25%（Cl. 6.9.3.5 最低要求）。請加大腰筋直徑或加密間距。`
    );
    warningsEn.push(
      `Transfer beam orthogonal web steel ratio ${webRhoProvidedPct.toFixed(3)}% < 0.25% minimum (Cl. 6.9.3.5).`
    );
  }
  if (linkSpacing_mm > ductilityMaxLinkSpacingMm) {
    warnings.push(
      `延性箍筋間距提示：轉換梁關鍵區（支座與轉換柱底）抗剪箍筋間距建議 ≤ min(150 mm, 8 d_b) = ${ductilityMaxLinkSpacingMm} mm（Cl. 9.9.1.3(b)，2023 年 6 月修訂）。`
    );
    warningsEn.push(
      `Ductility confinement note: link spacing in critical zones should be <= min(150 mm, 8 db) = ${ductilityMaxLinkSpacingMm} mm (Cl. 9.9.1.3(b), Jun 2023 Amend.).`
    );
  }
  if (cyUp > b) {
    warnings.push(
      `上層轉換柱寬度 cy (${cyUp} mm) 大於轉換梁寬 bw (${b} mm)，承壓計算已保守截斷至 bw = ${b} mm；請覆核柱突出翼緣傳力詳圖。`
    );
    warningsEn.push(
      `Upper column width cy (${cyUp} mm) exceeds beam width bw (${b} mm); bearing area capped at bw = ${b} mm.`
    );
  }

  const steps: TraceableStep[] = [
    {
      stepId: 'beam.transfer.regime',
      category: 'LOAD',
      title: '轉換梁深梁判別與壓拉桿傾角檢核（Cl. 5.2.1.1 & Cl. 6.9.2）',
      titleEn: 'Transfer Beam Deep-Beam Classification & STM Strut Angle (Cl. 5.2.1.1 & Cl. 6.9.2)',
      symbol: 'l_0 / h, θ',
      value: `${l0OverH.toFixed(2)} · ${thetaLeftDeg.toFixed(1)}°`,
      unit: isDeepBeam ? 'DEEP STM' : 'FLEXURAL',
      sourcePages: [36, 45],
      formulaLatex: String.raw`\frac{l_0}{h} \le ${deepBeamLimit.toFixed(1)},\quad a_v = x_p - \frac{w_s + c_x}{2},\quad z_{\text{stm}} = \min(0.85d, 0.72L),\quad 25^\circ \le \theta = \arctan\!\left(\frac{z_{\text{stm}}}{x_p}\right) \le 60^\circ`,
      substitutionLatex: String.raw`\frac{l_0}{h} = \frac{${clearSpanMm.toFixed(0)}}{${h.toFixed(0)}} = ${l0OverH.toFixed(2)},\; \frac{a_{v,\min}}{d} = \frac{${avMinMm.toFixed(0)}}{${d_mm.toFixed(0)}} = ${avOverD.toFixed(2)},\; \theta_L = ${thetaLeftDeg.toFixed(1)}^\circ,\; \theta_R = ${thetaRightDeg.toFixed(1)}^\circ`,
      workingGroups: [
        {
          id: 'tb-geom',
          title: '① 淨跨與淨剪跨幾何 / Clear span & shear-span geometry',
          lines: [
            String.raw`l_0 = L - w_s = ${L_mm.toFixed(0)} - ${wsSup.toFixed(0)} = ${clearSpanMm.toFixed(0)}\text{ mm},\quad l_0/h = ${l0OverH.toFixed(3)}`,
            String.raw`a_{v,L} = ${avLeftMm.toFixed(0)}\text{ mm},\quad a_{v,R} = ${avRightMm.toFixed(0)}\text{ mm},\quad a_{v,\min}/d = ${avOverD.toFixed(3)}`,
          ],
        },
        {
          id: 'tb-angle',
          title: '② 壓拉桿內力臂與傾角（Cl. 6.9.2 2024 年 4 月修訂）',
          lines: [
            String.raw`z_{\text{stm}} = \min(0.85 \times ${d_mm.toFixed(1)},\; 0.72 \times ${L_mm.toFixed(0)}) = ${zStmMm.toFixed(1)}\text{ mm}`,
            String.raw`\theta_L = \arctan(${zStmMm.toFixed(1)} / ${xpMm.toFixed(0)}) = ${thetaLeftDeg.toFixed(2)}^\circ,\quad \theta_R = ${thetaRightDeg.toFixed(2)}^\circ \in [25^\circ, 60^\circ]`,
          ],
        },
      ],
      status: !thetaWithin25To60 ? (isDeepBeam ? 'FAIL' : 'WARN') : 'PASS',
      note: `${isDeepBeam ? '屬深轉換梁／D 區（l₀/h ≤ 限值或 av/d ≤ 2.0），必須以屋宇署 2024 年 4 月修訂 Cl. 6.9 壓拉桿模型（STM）控制。' : '屬彎曲主控轉換梁，但仍於上層轉換柱及支座 D 區同步檢核 Cl. 6.9 節點承壓與壓拉桿平衡。'} 另依 Cl. 5.5(g)，轉換層相對於下層（Hs = ${storeyBelowM.toFixed(2)} m）之相對側向位移不得超過 Hs/700 = ${lateralDriftLimitMm.toFixed(1)} mm。`,
      noteEn: `${isDeepBeam ? 'Classified as Deep Transfer Beam / D-Region; HK BD Apr 2024 Amend. Cl. 6.9 STM governs.' : 'Flexural Transfer Beam with localized Cl. 6.9 D-region checks.'} Per Cl. 5.5(g), relative lateral drift <= Hs/700 = ${lateralDriftLimitMm.toFixed(1)} mm.`,
      copSource: makeTransferCopRef(
        'Section 6 — Strut-and-Tie System (Apr 2024 Amend.)',
        'Cl. 5.2.1.1(a), Cl. 5.5(g), Cl. 6.1.2.1(a) & Cl. 6.9.2',
        5,
        undefined,
        'Fig. 6.21 – 6.22 (Apr 2024 Amend. p. 5–6)',
        true
      ),
    },
    {
      stepId: 'beam.transfer.stm_strut_nodes',
      category: 'AXIAL',
      title: '壓拉桿斜壓桿與 C-C-C / C-C-T 節點壓應力（Eq. 6.74–6.79）',
      titleEn: 'STM Strut, C-C-C / C-C-T Node & Bearing Stresses (Eq. 6.74–6.79)',
      symbol: 'σ_s / f_ce',
      value: `${sigmaStrutMPa.toFixed(2)} / ${fceStrutMPa.toFixed(2)}`,
      unit: 'MPa',
      formulaLatex: String.raw`f_{ce,\text{strut}} = 0.32 m f_{cu}\;(\text{Eq. 6.74}),\quad f_{ce,\text{CCC}} = 0.45 m f_{cu}\;(\text{Eq. 6.75}),\quad f_{ce,\text{CCT}} = f_{cb} = 0.40 m f_{cu}\;(\text{Eq. 6.76/6.79})`,
      substitutionLatex: String.raw`\sigma_{\text{strut}} = \frac{${Cs_max_kN.toFixed(0)}\times 10^3}{${b}\times ${wStrutMm.toFixed(0)}} = ${sigmaStrutMPa.toFixed(2)} \le ${fceStrutMPa.toFixed(2)}\text{ MPa},\; \sigma_{b,\text{top}} = ${sigmaNodeTopCCC_MPa.toFixed(2)} \le ${fcbBedded_MPa.toFixed(2)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tb-strut',
          title: '① 斜壓桿力與壓應力（Eq. 6.74，保守取約束係數 m = 1.0）',
          lines: [
            String.raw`R_L = ${R_left_kN.toFixed(1)}\text{ kN},\; R_R = ${R_right_kN.toFixed(1)}\text{ kN} \Rightarrow C_{s,L} = ${Cs_left_kN.toFixed(1)}\text{ kN},\; C_{s,R} = ${Cs_right_kN.toFixed(1)}\text{ kN}`,
            String.raw`w_{\text{strut}} = w_s\sin\theta + w_t\cos\theta = ${wsSup}\sin(${(govThetaRad * 180 / Math.PI).toFixed(1)}^\circ) + ${wtNodeMm.toFixed(0)}\cos(${(govThetaRad * 180 / Math.PI).toFixed(1)}^\circ) = ${wStrutMm.toFixed(1)}\text{ mm}`,
            String.raw`\sigma_{\text{strut}} = ${sigmaStrutMPa.toFixed(2)}\text{ MPa} \le f_{ce,\text{strut}} = 0.32 \times 1.0 \times ${fcu} = ${fceStrutMPa.toFixed(2)}\text{ MPa}\quad(\text{Util } ${(strutUtilRatio * 100).toFixed(1)}\%)`,
          ],
        },
        {
          id: 'tb-nodes',
          title: '② 上層轉換柱 C-C-C 節點承壓（Eq. 6.75 & 6.79）與支座 C-C-T 節點（Eq. 6.76）',
          lines: [
            String.raw`\sigma_{b,\text{top}} = \frac{${Pd_kN.toFixed(1)}\times 10^3}{${cxUp}\times ${effTopBearingWidthMm}} = ${sigmaNodeTopCCC_MPa.toFixed(2)}\text{ MPa} \le f_{cb} = 0.40\times ${fcu} = ${fcbBedded_MPa.toFixed(2)}\text{ MPa}\;(f_{ce,\text{CCC}} = ${fceNodeCCC_MPa.toFixed(2)}\text{ MPa})`,
            String.raw`\sigma_{\text{sup,CCT}} = \frac{${maxSupportReactionKN.toFixed(1)}\times 10^3}{${wsSup}\times ${b}} = ${sigmaNodeSupCCT_MPa.toFixed(2)}\text{ MPa} \le f_{ce,\text{CCT}} = 0.40\times ${fcu} = ${fceNodeCCT_MPa.toFixed(2)}\text{ MPa}`,
          ],
        },
      ],
      status:
        strutUtilRatio > 1 || topBearingUtilRatio > 1 || supBearingUtilRatio > 1 ? 'FAIL' : 'PASS',
      note: `保守取約束係數 m = 1.00（未計入立體約束放大）；上層轉換柱整澆界面採用 Eq. 6.79 墊層承壓限值 0.40 m fcu（嚴於 C-C-C 節點 0.45 m fcu）。`,
      noteEn: `Conservative confinement factor m = 1.00; upper monolithic column interface governed by Eq. 6.79 bedded bearing 0.40 m fcu (stricter than C-C-C 0.45 m fcu).`,
      copSource: makeTransferCopRef(
        'Section 6 — Strut-and-Tie System (Apr 2024 Amend.)',
        'Cl. 6.9.3.1, Cl. 6.9.3.2 & Cl. 6.9.3.3',
        7,
        'Eq. 6.74 – 6.79',
        'Fig. 6.23 – 6.24 (Apr 2024 Amend. p. 6–8)',
        true
      ),
    },
    {
      stepId: 'beam.transfer.stm_tie_web',
      category: 'FLEXURE',
      title: '底部拉桿鋼筋（Eq. 6.81）與腹板 0.25% 正交防裂腰筋（Cl. 6.9.3.5）',
      titleEn: 'STM Bottom Tension Tie (Eq. 6.81) & 0.25% Orthogonal Web Steel (Cl. 6.9.3.5)',
      symbol: 'A_{s,tie}',
      value: `${As_tie_req_mm2.toFixed(0)} / ${As_prov_bottom_mm2.toFixed(0)}`,
      unit: 'mm²',
      formulaLatex: String.raw`T_{\text{tie}} = \max\!\left(\frac{M_{\max}}{z_{\text{stm}}},\frac{P_d x_p (L-x_p)}{L z_{\text{stm}}}\right),\quad A_{s,\text{tie}} = \frac{T_{\text{tie}}}{0.87 f_y}\;(\text{Eq. 6.81}),\quad \rho_{\text{web}} \ge 0.25\%`,
      substitutionLatex: String.raw`T_{\text{tie}} = ${T_tie_kN.toFixed(1)}\text{ kN} \Rightarrow A_{s,\text{tie}} = ${As_tie_req_mm2.toFixed(0)}\text{ mm}^2 \le A_{s,\text{prov}} = ${As_prov_bottom_mm2.toFixed(0)}\text{ mm}^2,\; \rho_{\text{web}} = ${webRhoProvidedPct.toFixed(3)}\%`,
      workingGroups: [
        {
          id: 'tb-tie',
          title: '① 壓拉桿底部受拉筋需求與錨固（Eq. 6.81 & Fig. 6.25）',
          lines: [
            String.raw`T_{\text{tie}} = ${T_tie_kN.toFixed(1)}\text{ kN},\quad A_{s,\text{tie,req}} = \frac{${T_tie_kN.toFixed(1)}\times 10^3}{0.87 \times ${effectiveFy}} = ${As_tie_req_mm2.toFixed(1)}\text{ mm}^2`,
            String.raw`A_{s,\text{prov}} = ${As_prov_bottom_mm2.toFixed(1)}\text{ mm}^2 \Rightarrow \text{Util}_{\text{tie}} = ${(tieUtilRatio * 100).toFixed(1)}\%`,
          ],
        },
        {
          id: 'tb-web',
          title: '② 腹板雙面正交防裂腰筋（Cl. 6.9.3.5 ≥ 0.25%）',
          lines: [
            String.raw`\text{Web Mesh: 2 faces }\varnothing${webBarDia}\text{@}${webSpacing}\text{ mm} \Rightarrow \rho_{\text{web}} = \frac{2 \times ${webBarAreaMm2.toFixed(1)}}{${b}\times ${webSpacing}} = ${webRhoProvidedPct.toFixed(3)}\% \ge 0.25\%`,
          ],
        },
      ],
      status: tieUtilRatio > 1 || !webSteelOk ? 'FAIL' : 'PASS',
      note: `依 Cl. 6.9.3.4(c) Fig. 6.25，底部拉桿主筋必須由斜壓桿邊緣與支座承壓面交點起算並延伸至支座節點外完成 Cl. 8.4 全錨固。`,
      noteEn: `Per Cl. 6.9.3.4(c) Fig. 6.25, bottom tie bars must achieve full Cl. 8.4 anchorage starting where the strut edge meets the bearing surface.`,
      copSource: makeTransferCopRef(
        'Section 6 — Strut-and-Tie Ties & Detailing (Apr 2024 Amend.)',
        'Cl. 6.9.3.4 & Cl. 6.9.3.5',
        9,
        'Eq. 6.81',
        'Fig. 6.25 (Apr 2024 Amend. p. 9–10)',
        true
      ),
    },
    {
      stepId: 'beam.transfer.short_shear',
      category: 'SHEAR',
      title: '短剪跨近支座增強抗剪與延性箍筋檢核（Cl. 6.1.2.5(g) & Cl. 9.9.1.3(b)）',
      titleEn: 'Short-Shear-Span Enhancement (Cl. 6.1.2.5(g)) & Ductility Links (Cl. 9.9.1.3(b))',
      symbol: 'v / v_{c,enh}',
      value: `${vSupportMPa.toFixed(2)} / ${vcEnhancedMPa.toFixed(2)}`,
      unit: 'MPa',
      sourcePages: [48, 51, 146],
      formulaLatex: String.raw`v_{c,\text{enh}} = \begin{cases} v_c \cdot \dfrac{2d}{a_v} & a_v < 2d \\ v_c & a_v \ge 2d \end{cases},\quad v = \frac{V}{b_w d} \le \min(0.8\sqrt{f_{cu}}, 7.0)\;(\text{Eq. 6.19})`,
      substitutionLatex: String.raw`a_{v,\min} = ${avMinMm.toFixed(0)}\text{ mm},\; v = ${vSupportMPa.toFixed(2)} \le v_{\max} = ${vMaxEq619MPa.toFixed(2)}\text{ MPa},\; v_{c,\text{enh}} = ${vcEnhancedMPa.toFixed(2)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tb-enh-shear',
          title: '① Cl. 6.1.2.5(g) 近支座抗剪增強與 Eq. 6.19 腹板壓碎上限',
          lines: [
            String.raw`v_c = ${vc_base_MPa.toFixed(3)}\text{ MPa},\quad \frac{2d}{a_{v,\min}} = ${(2 * d_mm / avMinMm).toFixed(3)} \Rightarrow v_{c,\text{enh}} = ${vcEnhancedMPa.toFixed(3)}\text{ MPa}`,
            String.raw`v_{\text{sup}} = ${vSupportMPa.toFixed(3)}\text{ MPa} \le v_{\max} = \min(0.8\sqrt{${fcu}}, 7.0) = ${vMaxEq619MPa.toFixed(3)}\text{ MPa}`,
          ],
        },
        {
          id: 'tb-ductility',
          title: '② Cl. 9.9.1.3(b) 關鍵區延性箍筋間距（2023 年 6 月修訂）',
          lines: [
            String.raw`s_{v,\text{ductility}} \le \min(150\text{ mm},\; 8 d_b) = ${ductilityMaxLinkSpacingMm}\text{ mm}\quad(\text{現配 } s_v = ${linkSpacing_mm.toFixed(0)}\text{ mm})`,
          ],
        },
      ],
      status:
        vSupportMPa > vMaxEq619MPa
          ? 'FAIL'
          : linkSpacing_mm > ductilityMaxLinkSpacingMm
          ? 'WARN'
          : 'PASS',
      note: `短剪跨抗剪增強（Cl. 6.1.2.5(g)）僅於底筋通過潛在斜裂面後滿足至少 d 延伸或等效錨固時有效；任何情況下支座面剪應力不得超過 Eq. 6.19 上限 ${vMaxEq619MPa.toFixed(2)} MPa。`,
      noteEn: `Short-shear-span enhancement (Cl. 6.1.2.5(g)) requires tension steel anchored by >= d past the inclined crack; support face stress must never exceed Eq. 6.19 limit ${vMaxEq619MPa.toFixed(2)} MPa.`,
      copSource: makeTransferCopRef(
        'Section 6 & 9 — Shear Enhancement & Ductility',
        'Cl. 6.1.2.5(g)–(h) & Cl. 9.9.1.3(b)',
        51,
        'Eq. 6.19 – 6.20',
        'Fig. 6.3 (p. 51) & Fig. 9.7 (p. 148)',
        false
      ),
    },
  ];

  return {
    result: {
      applicable: true,
      regime,
      clearSpanMm,
      l0OverH,
      deepBeamLimit,
      isDeepBeam,
      avLeftMm,
      avRightMm,
      avMinMm,
      avOverD,
      zStmMm,
      thetaLeftDeg,
      thetaRightDeg,
      thetaGoverningDeg,
      thetaWithin25To60,
      Pd_col_kN: Pd_kN,
      R_left_kN,
      R_right_kN,
      Cs_left_kN,
      Cs_right_kN,
      Cs_max_kN,
      T_tie_kN,
      As_tie_req_mm2,
      As_tie_prov_mm2: As_prov_bottom_mm2,
      tieUtilRatio,
      confinementFactorM,
      wStrutMm,
      sigmaStrutMPa,
      fceStrutMPa,
      strutUtilRatio,
      sigmaNodeTopCCC_MPa,
      fceNodeCCC_MPa,
      fcbBedded_MPa,
      topBearingUtilRatio,
      sigmaNodeSupCCT_MPa,
      fceNodeCCT_MPa,
      supBearingUtilRatio,
      shortShearSpanApplicable,
      vcBaseMPa: vc_base_MPa,
      vcEnhancedMPa,
      vSupportMPa,
      vMaxEq619MPa,
      webRhoProvidedPct,
      webRhoMinPct,
      webSteelOk,
      ductilityMaxLinkSpacingMm,
      lateralDriftLimitMm,
      status,
    },
    steps,
    warnings,
    warningsEn,
  };
}
