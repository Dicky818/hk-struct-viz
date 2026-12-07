import type {
  BeamAnalysisResult,
  BeamInputs,
  ConcreteGrade,
  CopSourceRef,
  DeflectionCheckOutput,
  FlexureDesignOutput,
  ShearDesignOutput,
  StationResult,
  TraceableStep,
} from '../types/structural';

const COP_CONCRETE_2013 = {
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
  amendmentStatus: 'Incl. Amendments Feb 2022, Jun 2023 & Apr 2024',
};

const COP_DIL_2011 = {
  codeId: 'BD_CoP_DIL_2011_2021Ed',
  codeTitle: 'Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)',
  amendmentStatus: '2021 Consolidated Edition',
};

function makeRef(
  section: string,
  clause: string,
  pdfPage: number,
  equationNo?: string,
  tableOrFigure?: string,
  applicabilityGuard?: string,
  useDil = false
): CopSourceRef {
  const base = useDil ? COP_DIL_2011 : COP_CONCRETE_2013;
  return {
    ...base,
    section,
    clause,
    equationNo,
    tableOrFigure,
    pdfPage,
    applicabilityGuard,
  };
}

/**
 * HK BD CoP Concrete 2013 Cl. 3.1.5, Table 3.2 (p. 16):
 * E_c,28 = 3.46 * sqrt(f_cu) + 3.21 (kN/mm2)
 */
export function concreteElasticModulus(fcu: number): number {
  return 3.46 * Math.sqrt(fcu) + 3.21;
}

/**
 * Pure section flexural design strictly per HK BD CoP Concrete 2013
 * Cl. 6.1.2.4(b)-(c), Figure 6.1, Equations 6.1 to 6.16 (pp. 45-47).
 */
export function designBeamFlexureHK2013(params: {
  M_kNm: number;
  b: number;
  d: number;
  d_prime: number;
  h?: number;
  fcu: number;
  fy?: number;
  redistributionPct?: number;
  mainBarDia?: number;
}): FlexureDesignOutput {
  const {
    M_kNm,
    b,
    d,
    d_prime,
    fcu,
    fy = 500,
    redistributionPct = 0,
    mainBarDia = 25,
  } = params;
  const h = params.h ?? d + 65;

  // Enforce Cl. 6.1.2.4(b): No redistribution permitted for 70 < fcu <= 100
  const effectiveRedist = fcu > 70 ? 0 : Math.min(Math.max(redistributionPct, 0), 30);
  const beta_b = 1 - effectiveRedist / 100;

  const M_Nmm = Math.abs(M_kNm) * 1e6;
  const K = M_Nmm / (b * d * d * fcu);

  // Determine K' and stress block factor alpha_z per Eq. 6.8, 6.9, 6.11
  let K_prime: number;
  let alpha_z: number;

  if (fcu <= 45) {
    alpha_z = 0.45;
    K_prime =
      effectiveRedist <= 10
        ? 0.156
        : 0.402 * (beta_b - 0.4) - 0.18 * Math.pow(beta_b - 0.4, 2);
  } else if (fcu <= 70) {
    alpha_z = 0.4;
    K_prime =
      effectiveRedist <= 10
        ? 0.12
        : 0.357 * (beta_b - 0.5) - 0.143 * Math.pow(beta_b - 0.5, 2);
  } else {
    alpha_z = 0.36;
    K_prime = 0.094;
  }

  // Table 9.1 minimum tension steel for rectangular flexure (fy = 500 -> 0.13 * alpha_min % of b*h)
  const alpha_min = Math.max((40 * Math.pow(fcu, 2 / 3)) / fy, 1.0);
  const baseMinPct = fy <= 250 ? 0.24 : 0.13;
  const As_min_mm2 = (baseMinPct / 100) * alpha_min * b * h;

  let z_mm: number;
  let x_mm: number;
  let As_req_mm2: number;
  let As_prime_req_mm2: number;
  let mode: 'singly_reinforced' | 'doubly_reinforced';

  if (K <= K_prime) {
    mode = 'singly_reinforced';
    const disc = Math.max(0.25 - K / 0.9, 0);
    z_mm = Math.min(d * (0.5 + Math.sqrt(disc)), 0.95 * d);
    x_mm = (d - z_mm) / alpha_z;
    As_req_mm2 = M_Nmm > 0 ? M_Nmm / (0.87 * fy * z_mm) : 0;
    As_prime_req_mm2 = 0;
  } else {
    mode = 'doubly_reinforced';
    const disc = Math.max(0.25 - K_prime / 0.9, 0);
    z_mm = d * (0.5 + Math.sqrt(disc));
    x_mm = (d - z_mm) / alpha_z;
    As_prime_req_mm2 = ((K - K_prime) * fcu * b * d * d) / (0.87 * fy * (d - d_prime));
    As_req_mm2 = (K_prime * fcu * b * d * d) / (0.87 * fy * z_mm) + As_prime_req_mm2;
  }

  // Compression bar yielding check (Cl. 6.1.2.4(c) for fy = 500, eps_cu = 0.0035 for fcu <= 60)
  const eps_cu = fcu <= 60 ? 0.0035 : 0.0035 - 0.00006 * Math.sqrt(fcu - 60);
  const dPrimeOverXLimit = 1 - 2.175e-3 / eps_cu;
  const compSteelYieldOk =
    mode === 'singly_reinforced' || x_mm <= 0 || d_prime / x_mm <= dPrimeOverXLimit;

  const barArea = (Math.PI * mainBarDia * mainBarDia) / 4;
  const targetAs = Math.max(As_req_mm2, As_min_mm2);
  const barCount = Math.max(2, Math.ceil(targetAs / barArea));
  const As_prov_mm2 = barCount * barArea;

  const compBarCount =
    As_prime_req_mm2 > 0 ? Math.max(2, Math.ceil(As_prime_req_mm2 / barArea)) : 2;
  const As_prime_prov_mm2 = compBarCount * barArea;

  // Approximate provided ultimate moment capacity Mu
  const Mu_singly_kNm = (0.87 * fy * As_prov_mm2 * z_mm) / 1e6;
  const Mu_cap_kNm =
    mode === 'singly_reinforced'
      ? Math.min(Mu_singly_kNm, (K_prime * fcu * b * d * d) / 1e6 + (0.87 * fy * As_prime_prov_mm2 * (d - d_prime)) / 1e6)
      : (K_prime * fcu * b * d * d) / 1e6 + (0.87 * fy * As_prime_prov_mm2 * (d - d_prime)) / 1e6;

  return {
    M_kNm: Math.abs(M_kNm),
    K,
    K_prime,
    beta_b,
    z_mm,
    x_mm,
    x_over_d: x_mm / d,
    As_req_mm2,
    As_prime_req_mm2,
    As_min_mm2,
    mode,
    barCount,
    compBarCount,
    As_prov_mm2,
    As_prime_prov_mm2,
    Mu_cap_kNm,
    compSteelYieldOk,
  };
}

/**
 * Pure shear design strictly per HK BD CoP Concrete 2013
 * Cl. 6.1.2.5, Equation 6.19, Table 6.2 & Table 6.3 (pp. 48-49).
 */
export function designBeamShearHK2013(params: {
  V_kN: number;
  V_max_kN?: number;
  bv: number;
  d: number;
  As_prov: number;
  fcu: number;
  fyv?: number;
  linkDia?: number;
}): ShearDesignOutput {
  const { V_kN, bv, d, As_prov, fcu, fyv = 500, linkDia = 10 } = params;
  const V_max_kN = params.V_max_kN ?? V_kN;

  const v_MPa = (Math.abs(V_kN) * 1e3) / (bv * d);
  const v_max_MPa = Math.min(0.8 * Math.sqrt(fcu), 7.0);

  const rho = Math.min(Math.max((100 * As_prov) / (bv * d), 0.15), 3.0);
  const sizeFactor = Math.max(Math.pow(400 / d, 0.25), 1.0);
  const fcuForVc = Math.min(fcu, 40);
  const vc_MPa =
    (0.79 / 1.25) *
    Math.pow(rho, 1 / 3) *
    sizeFactor *
    Math.pow(fcuForVc / 25, 1 / 3);

  // HK CoP 2013 Table 6.2 Note 2: vr = 0.4*(min(fcu,80)/40)^(2/3) for fcu > 40
  const vr_MPa =
    fcu <= 40 ? 0.4 : 0.4 * Math.pow(Math.min(fcu, 80) / 40, 2 / 3);

  let status: ShearDesignOutput['status'];
  let Asv_over_sv: number | null;

  if (v_MPa > v_max_MPa) {
    status = 'FAIL_WEB_CRUSHING';
    Asv_over_sv = null;
  } else if (v_MPa <= 0.5 * vc_MPa) {
    status = 'NOMINAL_OR_NONE';
    Asv_over_sv = 0;
  } else if (v_MPa < vc_MPa + vr_MPa) {
    status = 'MIN_LINKS';
    Asv_over_sv = (vr_MPa * bv) / (0.87 * fyv);
  } else {
    status = 'DESIGN_LINKS';
    Asv_over_sv = (bv * (v_MPa - vc_MPa)) / (0.87 * fyv);
  }

  // Two-legged link area Asv = 2 * pi/4 * dia^2
  const Asv_2legs = 2 * ((Math.PI * linkDia * linkDia) / 4);
  const minLinkRatio = (vr_MPa * bv) / (0.87 * fyv);
  const governingRatio =
    Asv_over_sv && Asv_over_sv > 0 ? Asv_over_sv : minLinkRatio;
  const maxSpacingCode = Math.min(0.75 * d, 300);
  const rawSpacing = governingRatio > 0 ? Asv_2legs / governingRatio : maxSpacingCode;
  // Round down to practical 25 mm increment (min 75 mm)
  const sv_mm = Math.max(75, Math.floor(Math.min(rawSpacing, maxSpacingCode) / 25) * 25);

  return {
    V_max_kN: Math.abs(V_max_kN),
    V_crit_kN: Math.abs(V_kN),
    v_MPa,
    v_max_MPa,
    vc_MPa,
    vr_MPa,
    Asv_over_sv,
    sv_mm,
    status,
  };
}

/**
 * Full beam structural analysis (BMD, SFD, AFD, SLS deflection) + HK BD CoP 2013 traceable design.
 */
export function analyzeBeam(inputs: BeamInputs): BeamAnalysisResult {
  const {
    supportType,
    spanM,
    widthMm: b,
    depthMm: h,
    coverMm,
    fcu,
    fy,
    fyv,
    includeSelfWeight,
    gkExtra,
    qk,
    pointLoadGk,
    pointLoadQk,
    axialNk,
    redistributionPct,
    mainBarDia,
    linkDia,
  } = inputs;

  // Section geometry
  const d_mm = Math.max(h - coverMm - linkDia - mainBarDia / 2, 100);
  const d_prime_mm = coverMm + linkDia + mainBarDia / 2;
  const Ec_kNmm2 = concreteElasticModulus(fcu);
  // Gross cracked-averaged second moment of area (0.5 * Ig for SLS elastic deflection estimation)
  const Ig_mm4 = (b * Math.pow(h, 3)) / 12;
  const EI_kNm2 = (Ec_kNmm2 * 1e6) * (0.5 * Ig_mm4 * 1e-12); // kN·m²

  // Loads per CoP DIL 2011 Appendix A (RC density = 24 kN/m3) & Concrete CoP Table 2.1
  const selfWeight_kNm = includeSelfWeight ? 24.0 * (b / 1000) * (h / 1000) : 0;
  const gkTotal = selfWeight_kNm + gkExtra;
  const wd_kNm = 1.4 * gkTotal + 1.6 * qk;
  const wSls_kNm = gkTotal + qk;
  const Pd_kN = 1.4 * pointLoadGk + 1.6 * pointLoadQk;
  const PSls_kN = pointLoadGk + pointLoadQk;
  const Nd_kN = 1.4 * axialNk;

  const totalLengthM = supportType === 'two-span-continuous' ? spanM * 2 : spanM;
  const numStations = 120;
  const stations: StationResult[] = [];
  const reactions_kN: number[] = [];

  // Effective redistribution only allowed on continuous beam with fcu <= 70
  const appliedRedistPct =
    supportType === 'two-span-continuous' && fcu <= 70
      ? Math.min(Math.max(redistributionPct, 0), 30)
      : 0;
  const redistFactor = 1 - appliedRedistPct / 100;

  if (supportType === 'simply-supported') {
    const L = spanM;
    const R = (wd_kNm * L) / 2 + Pd_kN / 2;
    reactions_kN.push(R, R);
    for (let i = 0; i <= numStations; i++) {
      const x = (L * i) / numStations;
      const V = R - wd_kNm * x - (x >= L / 2 ? Pd_kN : 0);
      const M = R * x - 0.5 * wd_kNm * x * x - (x >= L / 2 ? Pd_kN * (x - L / 2) : 0);
      // Elastic deflection (m -> mm)
      const deltaUdl =
        (wSls_kNm * x * (Math.pow(L, 3) - 2 * L * x * x + Math.pow(x, 3))) / (24 * EI_kNm2);
      const xSym = Math.min(x, L - x);
      const deltaPt =
        (PSls_kN * xSym * (3 * L * L - 4 * xSym * xSym)) / (48 * EI_kNm2);
      stations.push({
        x,
        M,
        V,
        N: Nd_kN,
        deltaMm: (deltaUdl + deltaPt) * 1000,
        utilFlexure: 0,
        utilShear: 0,
      });
    }
  } else if (supportType === 'cantilever') {
    // Fixed support at x = 0, free tip at x = L
    const L = spanM;
    const R0 = wd_kNm * L + Pd_kN;
    reactions_kN.push(R0);
    for (let i = 0; i <= numStations; i++) {
      const x = (L * i) / numStations;
      const rem = L - x;
      const V = wd_kNm * rem + Pd_kN;
      const M = -(0.5 * wd_kNm * rem * rem + Pd_kN * rem);
      const deltaUdl =
        (wSls_kNm * x * x * (6 * L * L - 4 * L * x + x * x)) / (24 * EI_kNm2);
      const deltaPt = (PSls_kN * x * x * (3 * L - x)) / (6 * EI_kNm2);
      stations.push({
        x,
        M,
        V,
        N: Nd_kN,
        deltaMm: (deltaUdl + deltaPt) * 1000,
        utilFlexure: 0,
        utilShear: 0,
      });
    }
  } else {
    // Two equal spans [0, L] and [L, 2L] with mid-span point load Pd on each span
    // Elastic interior support moment: M_B_elastic = -(w*L^2/8 + 3*P*L/16)
    const L = spanM;
    const MB_elastic = -(wd_kNm * L * L) / 8 - (3 * Pd_kN * L) / 16;
    const MB = MB_elastic * redistFactor; // Negative hogging moment at interior support B
    const RA = (wd_kNm * L) / 2 + Pd_kN / 2 + MB / L; // Note MB < 0 reduces RA
    const RB = wd_kNm * L + Pd_kN - 2 * (MB / L);     // Increased interior reaction
    reactions_kN.push(RA, RB, RA);

    const MB_sls = -(wSls_kNm * L * L) / 8 - (3 * PSls_kN * L) / 16;
    const RA_sls = (wSls_kNm * L) / 2 + PSls_kN / 2 + MB_sls / L;

    for (let i = 0; i <= numStations; i++) {
      const x = (2 * L * i) / numStations;
      const inFirstSpan = x <= L;
      const xi = inFirstSpan ? x : 2 * L - x; // Symmetric distance from outer support
      const signV = inFirstSpan ? 1 : -1;
      const V_mag = RA - wd_kNm * xi - (xi >= L / 2 ? Pd_kN : 0);
      const V = signV * V_mag;
      const M = RA * xi - 0.5 * wd_kNm * xi * xi - (xi >= L / 2 ? Pd_kN * (xi - L / 2) : 0);

      // Elastic deflection for propped cantilever equivalent of half two-span beam
      const u = xi;
      const deltaUdl =
        (wSls_kNm * u * (Math.pow(L, 3) - 3 * L * u * u + 2 * Math.pow(u, 3))) / (48 * EI_kNm2);
      // Superposition of simply-supported point load minus hogging end moment effect
      const uSym = Math.min(u, L - u);
      const deltaPtSS = (PSls_kN * uSym * (3 * L * L - 4 * uSym * uSym)) / (48 * EI_kNm2);
      const mEndPt = (3 * PSls_kN * L) / 16;
      const deltaEndM = (mEndPt * u * (L * L - u * u)) / (6 * L * EI_kNm2);
      const deltaPt = Math.max(0, deltaPtSS - deltaEndM);

      // Keep SLS reaction consistent
      void RA_sls;
      stations.push({
        x,
        M,
        V,
        N: Nd_kN,
        deltaMm: Math.max(0, (deltaUdl + deltaPt) * 1000),
        utilFlexure: 0,
        utilShear: 0,
      });
    }
  }

  let maxSagging_kNm = 0;
  let maxHogging_kNm = 0;
  let maxShear_kN = 0;
  let maxDeflection_mm = 0;

  for (const s of stations) {
    if (s.M > maxSagging_kNm) maxSagging_kNm = s.M;
    if (s.M < maxHogging_kNm) maxHogging_kNm = s.M;
    if (Math.abs(s.V) > maxShear_kN) maxShear_kN = Math.abs(s.V);
    if (Math.abs(s.deltaMm) > maxDeflection_mm) maxDeflection_mm = Math.abs(s.deltaMm);
  }

  const governingMoment_kNm = Math.max(maxSagging_kNm, Math.abs(maxHogging_kNm));

  // Flexural Design per HK CoP 2013
  const flexure = designBeamFlexureHK2013({
    M_kNm: governingMoment_kNm,
    b,
    d: d_mm,
    d_prime: d_prime_mm,
    h,
    fcu,
    fy,
    redistributionPct: appliedRedistPct,
    mainBarDia,
  });

  // Critical shear at distance d from support face
  const d_m = d_mm / 1000;
  const V_crit_kN = Math.max(0, maxShear_kN - wd_kNm * d_m);
  const shear = designBeamShearHK2013({
    V_kN: V_crit_kN,
    V_max_kN: maxShear_kN,
    bv: b,
    d: d_mm,
    As_prov: flexure.As_prov_mm2,
    fcu,
    fyv,
    linkDia,
  });

  // Populate utilization ratios on every station for 3D heatmap
  for (const s of stations) {
    s.utilFlexure = flexure.Mu_cap_kNm > 0 ? Math.abs(s.M) / flexure.Mu_cap_kNm : 0;
    const localV = (Math.abs(s.V) * 1e3) / (b * d_mm);
    s.utilShear = shear.v_max_MPa > 0 ? localV / shear.v_max_MPa : 0;
  }

  // Axial thrust check per Cl. 6.1.2.4(a)
  const axialIgnoreLimit_kN = (0.1 * fcu * b * h) / 1e3;
  const axialIgnoredOk = Math.abs(Nd_kN) <= axialIgnoreLimit_kN;

  // SLS Deflection check per Cl. 7.3.4, Tables 7.3, 7.4, 7.5
  const basicRatio =
    supportType === 'cantilever'
      ? 7
      : supportType === 'simply-supported'
      ? 20
      : 23; // End span of two-span continuous rectangular beam (Table 7.3)
  const longSpanFactor =
    supportType !== 'cantilever' && spanM > 10 ? 10 / spanM : 1.0;

  // For deflection check, use mid-span sagging moment (or support moment for cantilever)
  const M_defl_kNm =
    supportType === 'cantilever' ? Math.abs(maxHogging_kNm) : Math.max(maxSagging_kNm, 1);
  const fs_MPa =
    (2 / 3) *
    fy *
    (Math.max(flexure.As_req_mm2, 1) / flexure.As_prov_mm2) *
    (1 / flexure.beta_b);
  const M_over_bd2 = (M_defl_kNm * 1e6) / (b * d_mm * d_mm);
  const tensionMF = Math.min(
    Math.max(0.55 + (477 - fs_MPa) / (120 * (0.9 + M_over_bd2)), 0.55),
    2.0
  );
  const rhoCompPct = (100 * flexure.As_prime_prov_mm2) / (b * d_mm);
  const compMF = Math.min(1 + rhoCompPct / (3 + rhoCompPct), 1.5);

  const allowableRatio = basicRatio * longSpanFactor * tensionMF * compMF;
  const actualRatio = (spanM * 1000) / d_mm;
  const deflection: DeflectionCheckOutput = {
    basicRatio,
    tensionMF,
    compMF,
    longSpanFactor,
    allowableRatio,
    actualRatio,
    fs_MPa,
    pass: actualRatio <= allowableRatio,
  };

  // Collect engineering warnings
  const warnings: string[] = [];
  if (fcu > 70 && redistributionPct > 0) {
    warnings.push(
      `混凝土等級 C${fcu} > 70 N/mm²：依 CoP Cl. 6.1.2.4(b) Eq. 6.3 禁止進行彎矩重分佈，系統已自動鎖定重分佈為 0%。`
    );
  }
  if (!axialIgnoredOk) {
    warnings.push(
      `設計軸力 |Nd| = ${Math.abs(Nd_kN).toFixed(1)} kN 超過 0.1·fcu·Ac = ${axialIgnoreLimit_kN.toFixed(1)} kN（Cl. 6.1.2.4(a)），不可按純受彎梁忽略軸力影響，須改按壓彎構件設計。`
    );
  }
  if (!flexure.compSteelYieldOk) {
    warnings.push(
      `d'/x = ${(d_prime_mm / flexure.x_mm).toFixed(2)} 超出受壓鋼筋屈服限值（Cl. 6.1.2.4(c)），受壓鋼筋應力低於 0.87·fy，建議加深截面或依 Figure 3.9 折減壓筋應力。`
    );
  }
  if (shear.status === 'FAIL_WEB_CRUSHING') {
    warnings.push(
      `設計剪應力 v = ${shear.v_MPa.toFixed(2)} MPa 超出香港屋宇署上限 min(0.8√fcu, 7.0) = ${shear.v_max_MPa.toFixed(2)} MPa（Cl. 6.1.2.5(a) Eq. 6.19），請加寬或加深梁截面。`
    );
  }
  if (!deflection.pass) {
    warnings.push(
      `實際跨高比 L/d = ${deflection.actualRatio.toFixed(2)} 超出容許值 ${deflection.allowableRatio.toFixed(2)}（Cl. 7.3.4 Table 7.3–7.5），請增加梁深 h 或增加配筋。`
    );
  }
  if (spanM * 1000 / h < 3.0) {
    warnings.push(
      `跨深比 L/h = ${((spanM * 1000) / h).toFixed(2)} < 3.0（深梁區間）：建議按 2024 年 4 月修訂新增之 Cl. 6.9 拉壓桿模型（Strut-and-Tie System）作詳細覆核。`
    );
  }

  const overallStatus: BeamAnalysisResult['overallStatus'] =
    shear.status === 'FAIL_WEB_CRUSHING' || !deflection.pass || !axialIgnoredOk
      ? 'FAIL'
      : warnings.length > 0
      ? 'WARN'
      : 'PASS';

  // Build complete CoP-traceable calculation steps
  const steps: TraceableStep[] = [
    {
      stepId: 'beam.load.uls',
      category: 'LOAD',
      title: '極限狀態均佈設計荷載 (ULS Load Combination)',
      symbol: 'w_d',
      value: Number(wd_kNm.toFixed(2)),
      unit: 'kN/m',
      formulaLatex: 'w_d = 1.4(G_{k,\\text{self}} + G_k) + 1.6 Q_k',
      substitutionLatex: `w_d = 1.4(${selfWeight_kNm.toFixed(2)} + ${gkExtra.toFixed(2)}) + 1.6(${qk.toFixed(2)}) = ${wd_kNm.toFixed(2)}\\text{ kN/m}`,
      status: 'INFO',
      note: includeSelfWeight
        ? `含混凝土自重 24.0 × ${(b / 1000).toFixed(2)} × ${(h / 1000).toFixed(2)} = ${selfWeight_kNm.toFixed(2)} kN/m（CoP DIL 2011 Appendix A）`
        : '未計入梁自重（手動關閉）',
      copSource: makeRef(
        'Section 2: Basis of Design',
        'Clause 2.3.2.1',
        11,
        undefined,
        'Table 2.1 (Load Combination 1: γf = 1.4 Dead, 1.6 Imposed)',
        '不利恆載取 γf = 1.4，不利活載取 γf = 1.6；混凝土密度 24 kN/m³ 依 CoP DIL 2011 Appendix A。'
      ),
    },
    {
      stepId: 'beam.axial.threshold',
      category: 'AXIAL',
      title: '梁軸向力忽略門檻檢核 (Axial Thrust Limit)',
      symbol: 'N_d',
      value: `${Math.abs(Nd_kN).toFixed(1)} / ${axialIgnoreLimit_kN.toFixed(1)}`,
      unit: 'kN',
      formulaLatex: '|N_d| \\le 0.1 f_{cu} A_c',
      substitutionLatex: `${Math.abs(Nd_kN).toFixed(1)} \\le 0.1 \\times ${fcu} \\times ${b} \\times ${h} \\times 10^{-3} = ${axialIgnoreLimit_kN.toFixed(1)}\\text{ kN}`,
      status: axialIgnoredOk ? 'PASS' : 'FAIL',
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(a)',
        45,
        undefined,
        'Beam section analysis assumptions',
        '當設計極限軸力不超過 0.1·fcu·Ac 時，梁截面抗彎分析可忽略軸力效應。'
      ),
    },
    {
      stepId: 'beam.flexure.k_factor',
      category: 'FLEXURE',
      title: '受彎無因次係數與受壓區限值 (K vs K′)',
      symbol: 'K / K′',
      value: `${flexure.K.toFixed(4)} / ${flexure.K_prime.toFixed(3)}`,
      unit: '-',
      formulaLatex: 'K = \\frac{M}{b d^2 f_{cu}}, \\quad K \\le K\' \\Rightarrow \\text{單筋}',
      substitutionLatex: `K = \\frac{${flexure.M_kNm.toFixed(1)}\\times 10^6}{${b}\\times ${d_mm.toFixed(0)}^2 \\times ${fcu}} = ${flexure.K.toFixed(4)} ${flexure.K <= flexure.K_prime ? '\\le' : '>'} K' = ${flexure.K_prime.toFixed(3)}`,
      status: flexure.mode === 'singly_reinforced' ? 'PASS' : 'WARN',
      note:
        flexure.mode === 'singly_reinforced'
          ? 'K ≤ K′，屬單筋矩形截面（不需配置受壓鋼筋）'
          : 'K > K′，屬雙筋矩形截面（須按 Eq. 6.15–6.16 配置受壓鋼筋 As′）',
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(b)-(c)',
        46,
        appliedRedistPct > 10 ? 'Equation 6.7 & Equation 6.9' : 'Equation 6.7 & Equation 6.8',
        'Figure 6.1 (Simplified stress block)',
        `香港強度分檔：fcu ≤ 45 取 K′=0.156；45 < fcu ≤ 70 取 0.120；70 < fcu ≤ 100 取 0.094 且禁用彎矩重分佈。`
      ),
    },
    {
      stepId: 'beam.flexure.lever_arm',
      category: 'FLEXURE',
      title: '內力臂與中性軸深度 (Lever Arm z & Neutral Axis x)',
      symbol: 'z / x',
      value: `${flexure.z_mm.toFixed(1)} / ${flexure.x_mm.toFixed(1)}`,
      unit: 'mm',
      formulaLatex: `z = d\\left(0.5 + \\sqrt{0.25 - \\frac{${flexure.mode === 'singly_reinforced' ? 'K' : "K'" }}{0.9}}\\right) \\le 0.95d, \\quad x = \\frac{d-z}{${fcu <= 45 ? '0.45' : fcu <= 70 ? '0.40' : '0.36'}}`,
      substitutionLatex: `z = ${flexure.z_mm.toFixed(1)}\\text{ mm } (${(flexure.z_mm / d_mm).toFixed(2)}d), \\quad x = ${flexure.x_mm.toFixed(1)}\\text{ mm } (${flexure.x_over_d.toFixed(2)}d)`,
      status: 'PASS',
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(c)',
        46,
        flexure.mode === 'singly_reinforced'
          ? 'Equation 6.10 & Equation 6.11'
          : 'Equation 6.13 & Equation 6.14',
        'Figure 6.1',
        '純受彎截面內力臂上限為 0.95d（Cl. 6.1.2.4(a)(v)）；中性軸換算係數隨混凝土等級分段（0.45 / 0.40 / 0.36）。'
      ),
    },
    {
      stepId: 'beam.flexure.steel',
      category: 'FLEXURE',
      title: '縱向受拉與受壓配筋面積 (As & As′)',
      symbol: 'As,req',
      value: `${flexure.As_req_mm2.toFixed(0)} (配 ${flexure.barCount}T${mainBarDia} = ${flexure.As_prov_mm2.toFixed(0)})`,
      unit: 'mm²',
      formulaLatex:
        flexure.mode === 'singly_reinforced'
          ? 'A_s = \\frac{M}{0.87 f_y z} \\ge A_{s,\\min}'
          : "A_s' = \\frac{(K-K')f_{cu}bd^2}{0.87 f_y (d-d')}, \\quad A_s = \\frac{K'f_{cu}bd^2}{0.87 f_y z} + A_s'",
      substitutionLatex:
        flexure.mode === 'singly_reinforced'
          ? `A_s = \\frac{${flexure.M_kNm.toFixed(1)}\\times 10^6}{0.87\\times ${fy}\\times ${flexure.z_mm.toFixed(1)}} = ${flexure.As_req_mm2.toFixed(0)}\\text{ mm}^2 \\; (A_{s,\\min} = ${flexure.As_min_mm2.toFixed(0)}\\text{ mm}^2)`
          : `A_s' = ${flexure.As_prime_req_mm2.toFixed(0)}\\text{ mm}^2, \\quad A_s = ${flexure.As_req_mm2.toFixed(0)}\\text{ mm}^2`,
      status: flexure.compSteelYieldOk ? 'PASS' : 'WARN',
      note: `最小配筋面積 As,min = ${flexure.As_min_mm2.toFixed(0)} mm²（Table 9.1，αmin = ${Math.max((40 * Math.pow(fcu, 2 / 3)) / fy, 1.0).toFixed(2)}）`,
      copSource: makeRef(
        'Section 6 & Section 9',
        'Clause 6.1.2.4(c) & Clause 9.2.1.1',
        46,
        flexure.mode === 'singly_reinforced'
          ? 'Equation 6.12'
          : 'Equation 6.15 & Equation 6.16',
        'Table 9.1 (p. 136)',
        '鋼筋分項安全係數 γm = 1.15（1/1.15 ≈ 0.87，Table 2.3）；高強混凝土須乘以 αmin = max(40·fcu^(2/3)/fy, 1.0)。'
      ),
    },
    {
      stepId: 'beam.shear.stress',
      category: 'SHEAR',
      title: '臨界截面設計剪應力與香港上限檢核 (v vs vmax)',
      symbol: 'v',
      value: `${shear.v_MPa.toFixed(3)} / ${shear.v_max_MPa.toFixed(2)}`,
      unit: 'N/mm²',
      formulaLatex: 'v = \\frac{V_d}{b_v d} \\le \\min\\left(0.8\\sqrt{f_{cu}},\\, 7.0\\text{ N/mm}^2\\right)',
      substitutionLatex: `v = \\frac{${shear.V_crit_kN.toFixed(1)}\\times 10^3}{${b}\\times ${d_mm.toFixed(0)}} = ${shear.v_MPa.toFixed(3)}\\text{ N/mm}^2 ${shear.v_MPa <= shear.v_max_MPa ? '\\le' : '>'} ${shear.v_max_MPa.toFixed(2)}\\text{ N/mm}^2`,
      status: shear.status === 'FAIL_WEB_CRUSHING' ? 'FAIL' : 'PASS',
      note: `控制截面取支座面起算距離 d = ${d_mm.toFixed(0)} mm 處（Vmax = ${shear.V_max_kN.toFixed(1)} kN → Vd = ${shear.V_crit_kN.toFixed(1)} kN）`,
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.5(a)',
        48,
        'Equation 6.19',
        'Table 6.2',
        '香港混凝土守則 2013 上限為 7.0 N/mm²（區別於舊版 BS 8110 之 5.0 N/mm²），已含 γm = 1.25。'
      ),
    },
    {
      stepId: 'beam.shear.links',
      category: 'SHEAR',
      title: '混凝土抗剪強度與箍筋配置 (vc, vr & Asv/sv)',
      symbol: 'Links',
      value:
        shear.status === 'FAIL_WEB_CRUSHING'
          ? '截面不足'
          : `T${linkDia}-${shear.sv_mm} (2 legs)`,
      unit: 'mm',
      formulaLatex:
        shear.status === 'DESIGN_LINKS'
          ? '\\frac{A_{sv}}{s_v} \\ge \\frac{b_v (v - v_c)}{0.87 f_{yv}}, \\quad s_v \\le 0.75d'
          : '\\frac{A_{sv}}{s_v} \\ge \\frac{v_r b_v}{0.87 f_{yv}}, \\quad v_r = 0.4\\left(\\frac{\\min(f_{cu},80)}{40}\\right)^{2/3}',
      substitutionLatex: `v_c = ${shear.vc_MPa.toFixed(3)},\\; v_r = ${shear.vr_MPa.toFixed(3)}\\text{ MPa} \\Rightarrow \\frac{A_{sv}}{s_v} = ${(shear.Asv_over_sv ?? 0).toFixed(3)}\\text{ mm}^2/\\text{mm} \\Rightarrow s_v = ${shear.sv_mm}\\text{ mm}`,
      status: shear.status === 'FAIL_WEB_CRUSHING' ? 'FAIL' : 'PASS',
      note: `狀態：${shear.status}；延性箍筋亦須兼顧 2023 年 6 月修訂 Cl. 9.9.1.3(b) Figure 9.6a。`,
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.5(b)-(d)',
        48,
        undefined,
        'Table 6.2 & Table 6.3 (pp. 48-49)',
        'Table 6.3 計算 vc 時 fcu 上限為 40 N/mm²；Table 6.2 Note 2 計算 vr 時 fcu > 40 須按 (fcu/40)^(2/3) 放大（上限 80）。'
      ),
    },
    {
      stepId: 'beam.sls.deflection',
      category: 'SLS',
      title: '正常使用極限狀態跨高比檢核 (Span/Depth Ratio)',
      symbol: 'L / d',
      value: `${deflection.actualRatio.toFixed(2)} / ${deflection.allowableRatio.toFixed(2)}`,
      unit: '-',
      formulaLatex: '\\left(\\frac{L}{d}\\right)_{\\text{act}} \\le \\left(\\frac{L}{d}\\right)_{\\text{basic}} \\times MF_t \\times MF_c \\times MF_{>10\\text{m}}',
      substitutionLatex: `${deflection.actualRatio.toFixed(2)} ${deflection.pass ? '\\le' : '>'} ${deflection.basicRatio} \\times ${deflection.tensionMF.toFixed(2)} \\times ${deflection.compMF.toFixed(2)} \\times ${deflection.longSpanFactor.toFixed(2)} = ${deflection.allowableRatio.toFixed(2)}`,
      status: deflection.pass ? 'PASS' : 'FAIL',
      note: `受拉鋼筋使用應力 fs = ${deflection.fs_MPa.toFixed(1)} N/mm²；估算彈性最大撓度 δ ≈ ${maxDeflection_mm.toFixed(2)} mm (L/${Math.round((spanM * 1000) / Math.max(maxDeflection_mm, 0.01))})`,
      copSource: makeRef(
        'Section 7: Serviceability Limit States',
        'Clause 7.3.4.2 - 7.3.4.5',
        107,
        undefined,
        'Table 7.3, Table 7.4 & Table 7.5 (pp. 107-108)',
        '跨度超過 10 m 且須限制間隔牆裂縫時須乘以 10/span（Cl. 7.3.4.3）；受拉修正上限 2.0，受壓修正上限 1.5。'
      ),
    },
  ];

  return {
    totalLengthM,
    d_mm,
    d_prime_mm,
    Ec_kNmm2,
    selfWeight_kNm,
    wd_kNm,
    Pd_kN,
    Nd_kN,
    reactions_kN,
    maxSagging_kNm,
    maxHogging_kNm,
    maxShear_kN,
    maxDeflection_mm,
    governingMoment_kNm,
    axialIgnoreLimit_kN,
    axialIgnoredOk,
    stations,
    flexure,
    shear,
    deflection,
    overallStatus,
    warnings,
    steps,
  };
}

export const HK_BEAM_PRESETS: Record<
  string,
  { label: string; desc: string; inputs: BeamInputs }
> = {
  residential: {
    label: '住宅標準跨梁 (C35)',
    desc: 'CoP DIL Class 1 住宅樓面次梁，6.0m 簡支，300×600',
    inputs: {
      supportType: 'simply-supported',
      spanM: 6.0,
      widthMm: 300,
      depthMm: 600,
      coverMm: 30,
      fcu: 35,
      fy: 500,
      fyv: 500,
      includeSelfWeight: true,
      gkExtra: 18,
      qk: 12,
      pointLoadGk: 0,
      pointLoadQk: 0,
      axialNk: 0,
      redistributionPct: 0,
      mainBarDia: 25,
      linkDia: 10,
    },
  },
  officeContinuous: {
    label: '商廈兩跨連續梁 (C45)',
    desc: 'CoP DIL Class 2 辦公室主梁，2×7.5m 連續，400×700',
    inputs: {
      supportType: 'two-span-continuous',
      spanM: 7.5,
      widthMm: 400,
      depthMm: 700,
      coverMm: 35,
      fcu: 45,
      fy: 500,
      fyv: 500,
      includeSelfWeight: true,
      gkExtra: 26,
      qk: 22,
      pointLoadGk: 35,
      pointLoadQk: 25,
      axialNk: 80,
      redistributionPct: 15,
      mainBarDia: 25,
      linkDia: 10,
    },
  },
  cantileverBalcony: {
    label: '外挑懸臂露台梁 (C40)',
    desc: '2.8m 懸臂梁承托露台及護欄線荷載，300×550',
    inputs: {
      supportType: 'cantilever',
      spanM: 2.8,
      widthMm: 300,
      depthMm: 550,
      coverMm: 35,
      fcu: 40,
      fy: 500,
      fyv: 500,
      includeSelfWeight: true,
      gkExtra: 16,
      qk: 15,
      pointLoadGk: 18,
      pointLoadQk: 10,
      axialNk: 0,
      redistributionPct: 0,
      mainBarDia: 25,
      linkDia: 10,
    },
  },
  transferC80: {
    label: '高強混凝土重載梁 (C80)',
    desc: '測試 HK CoP C70–C100 強度分檔（K′=0.094、禁止重分佈、vmax=7.0 MPa）',
    inputs: {
      supportType: 'simply-supported',
      spanM: 8.5,
      widthMm: 500,
      depthMm: 950,
      coverMm: 40,
      fcu: 80,
      fy: 500,
      fyv: 500,
      includeSelfWeight: true,
      gkExtra: 45,
      qk: 35,
      pointLoadGk: 140,
      pointLoadQk: 90,
      axialNk: 250,
      redistributionPct: 0,
      mainBarDia: 32,
      linkDia: 12,
    },
  },
};

export const CONCRETE_GRADES: ConcreteGrade[] = [
  30, 35, 40, 45, 50, 60, 70, 80, 90, 100,
];
