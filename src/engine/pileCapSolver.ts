import type { ConcreteGrade, HkBarDia, SteelGrade } from '../types/structural';

export type PileCapCount = 2 | 3 | 4;
export type PileCapVerdict = 'PASS' | 'WARN' | 'FAIL' | 'BLOCKED' | 'NOT_ASSESSED';

export interface PileCapInputs {
  pileCount: PileCapCount;
  /** Pile diameter φ (mm) */
  pileDiaMm: number;
  /** Pile centre-to-centre spacing along X (mm); also equilateral side L for 3-pile cap */
  pileSpacingXMm: number;
  /** Pile centre-to-centre spacing along Y (mm); used for 4-pile cap (equals X for square) */
  pileSpacingYMm: number;
  /** Concrete edge clearance beyond outer pile face (mm, typically >= 150 mm) */
  edgeClearanceMm: number;
  /** Overall pile cap depth h (mm) */
  thicknessMm: number;
  /** Pile cut-off embedment into cap soffit (mm, typically 75–100 mm; cover measured above cut-off or soffit per HK detailing) */
  pileEmbedmentMm: number;
  /** Supported column width cx (mm, along X) */
  colCxMm: number;
  /** Supported column depth cy (mm, along Y) */
  colCyMm: number;
  /** Nominal cover to bottom main reinforcement (mm, typically 75 mm) */
  coverMm: number;
  /** Concrete cube strength fcu (MPa) */
  fcu: ConcreteGrade;
  /** Main steel grade (500B / 500C / 250) */
  steelGrade: SteelGrade;
  /** Bottom main bar diameter along X / primary band (mm) */
  barDiaXMm: HkBarDia;
  /** Number of bottom bars across full cap width in X / per band for 3-pile */
  barCountX: number;
  /** Bottom main bar diameter along Y (mm, used for 4-pile & 2-pile distribution) */
  barDiaYMm: HkBarDia;
  /** Number of bottom bars across full cap width in Y (used for 4-pile) */
  barCountY: number;
  /** When L/φ > 3, confirm bars are concentrated within 1.5φ of pile centrelines (Cl. 6.7.3.1) */
  concentrateBarsInPileBands: boolean;
  /** Characteristic column dead load Gk (kN, +downward) */
  gkKN: number;
  /** Characteristic column imposed load Qk (kN, +downward) */
  qkKN: number;
  /** Unfactored SLS moment Mx about Y-axis creating eccentricity along X (kN·m) */
  mxSlsKNm: number;
  /** Unfactored SLS moment My about X-axis creating eccentricity along Y (kN·m) */
  mySlsKNm: number;
  /** Factored ULS moment Mx (kN·m) */
  mxUlsKNm: number;
  /** Factored ULS moment My (kN·m) */
  myUlsKNm: number;
  /** Include pile cap self-weight (24.5 kN/m³) in SLS & ULS pile loads */
  includeCapSelfWeight: boolean;
  /** Mandatory allowable working load per pile P_allow (kN, SLS); null/<=0 fails closed BLOCKED */
  pileAllowableLoadKN: number | null;
  /** Mandatory geotechnical / pile test provenance reference (CoP Foundations 2017 Ch. 5) */
  pileProvenanceNote: string;
  /** Optional imported node label from Project Workspace */
  importedFromNode?: string;
}

export interface PilePoint {
  id: string;
  xMm: number;
  yMm: number;
  slsKN: number;
  ulsKN: number;
  slsUtil: number;
}

export interface PileCapStep {
  stepId: string;
  category: 'GEOMETRY' | 'LOAD' | 'FLEXURE' | 'SHEAR' | 'PUNCHING' | 'DETAILING';
  titleZh: string;
  titleEn: string;
  symbol: string;
  valueText: string;
  formulaLatex: string;
  substitutionLatex: string;
  verdict: PileCapVerdict;
  clauseRef: string;
  printedPage: string;
  pdfPage: number;
  codeUrl: string;
  noteZh: string;
  noteEn: string;
}

export interface PileCapResult {
  valid: boolean;
  blocked: boolean;
  blockReasons: string[];
  warnings: string[];
  geometry: {
    pileCount: PileCapCount;
    capLxMm: number;
    capLyMm: number;
    planAreaM2: number;
    capSelfWeightKN: number;
    dOuterMm: number;
    dInnerMm: number;
    dDesignMm: number;
    spacingRatioX: number;
    spacingRatioY: number;
    maxSpacingRatio: number;
    wideSpacingTriggered: boolean;
    /** Cap polygon vertices in mm centred at (0,0) for 2D/3D rendering */
    polygonMm: [number, number][];
  };
  loads: {
    nSlsColKN: number;
    nUlsColKN: number;
    nSlsTotalKN: number;
    nUlsTotalKN: number;
    piles: PilePoint[];
    pSlsMaxKN: number;
    pSlsMinKN: number;
    pUlsMaxKN: number;
    pUlsMinKN: number;
    slsUtilMax: number;
    tensionPileDetected: boolean;
    equilibriumResidualKN: number;
  };
  truss: {
    methodLabel: string;
    fyMPa: number;
    /** Tension per chord (4-pile) / per perimeter band (3-pile) / total tie (2-pile) in kN */
    tensionPerChordXKN: number;
    /** Full-section tension along X (2 chords for 4-pile, 1 for 2-pile, per-band for 3-pile) in kN */
    tensionTotalXKN: number;
    tensionPerChordYKN: number;
    tensionTotalYKN: number;
    /** Comparison column-face bending moment (kN·m) */
    bendingMomentFaceXKNm: number;
    strutAngleDeg: number;
    asReqXMm2: number;
    asReqYMm2: number;
    asMinXMm2: number;
    asMinYMm2: number;
    asMaxXMm2: number;
    asProvXMm2: number;
    asProvYMm2: number;
    /** Effective As in truss tie band (accounts for L/φ > 3 1.5φ band rule when bars not concentrated) */
    asEffXMm2: number;
    asEffYMm2: number;
    rhoGrossXPct: number;
    utilX: number;
    utilY: number;
    /** Cl. 8.4.4 / Table 8.4 full tension anchorage beyond pile centreline */
    anchorageLengthMm: number;
    availableStraightOverhangMm: number;
    bendUpHookRequired: boolean;
  };
  shear: {
    /** (1) Column-face perimeter maximum shear */
    u0Mm: number;
    vMaxAppliedMPa: number;
    vMaxAllowMPa: number;
    colFaceUtil: number;
    /** (2) Critical section at 0.2φ inside pile face */
    avXMm: number;
    avYMm: number;
    bvXMm: number;
    bvYMm: number;
    vDesignXKN: number;
    vDesignYKN: number;
    vAppliedXMPa: number;
    vAppliedYMPa: number;
    rhoShearXPct: number;
    depthFactor: number;
    vcBaseXMPa: number;
    vcBaseYMPa: number;
    enhFactorX: number;
    enhFactorY: number;
    vcEnhXMPa: number;
    vcEnhYMPa: number;
    /** Effective design shear resistance across full cut width (3φ strip weighted when L/φ > 3) */
    vcEffXMPa: number;
    vcEffYMPa: number;
    shearUtilX: number;
    shearUtilY: number;
    governingShearDir: 'X' | 'Y';
    /** (3) 1.5d Punching shear (exempt when L/φ <= 3 per Cl. 6.7.3.3) */
    punchingRequired: boolean;
    u1Mm: number;
    vPunchKN: number;
    v1MPa: number;
    vcPunchMPa: number;
    punchingUtil: number;
  };
  verdicts: {
    slsPileLoad: PileCapVerdict;
    trussFlexureX: PileCapVerdict;
    trussFlexureY: PileCapVerdict;
    colFaceShear: PileCapVerdict;
    criticalSectionShear: PileCapVerdict;
    punchingShear: PileCapVerdict;
    anchorageDetailing: PileCapVerdict;
    pileGeotechCapacity: PileCapVerdict;
    groupSettlementLateral: PileCapVerdict;
    overall: PileCapVerdict;
  };
  steps: PileCapStep[];
}

const CONCRETE_COP_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';
const FOUNDATIONS_COP_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf';
const GAMMA_CONCRETE = 24.5; // kN/m³ HK DIL CoP App. A

function fyFromGrade(g: SteelGrade): number {
  return g === '250' ? 250 : 500;
}

function vcTable63NoLinks(rhoPctRaw: number, dMm: number, fcu: number): {
  rhoClamped: number;
  depthFactor: number;
  fcuFactor: number;
  vcMPa: number;
} {
  // HKCP-2013 Table 6.3 (printed p.49 / PDF p.63):
  // - 100 As / (b d) clamped to [0.15, 3.0]
  // - (400/d)^0.25 floor is 0.67 without shear links (no upper 1.0 cap for d < 400)
  // - fcu capped at 80 MPa (Note 3)
  const rhoClamped = Math.min(3.0, Math.max(0.15, rhoPctRaw));
  const depthFactor = Math.max(0.67, Math.pow(400 / dMm, 0.25));
  const fcuFactor = Math.pow(Math.min(Math.max(25, fcu), 80) / 25, 1 / 3);
  const vcMPa = (0.79 / 1.25) * Math.pow(rhoClamped, 1 / 3) * depthFactor * fcuFactor;
  return { rhoClamped, depthFactor, fcuFactor, vcMPa };
}

function statusFromRatio(util: number): PileCapVerdict {
  if (!Number.isFinite(util)) return 'BLOCKED';
  if (util > 1.0) return 'FAIL';
  return 'PASS';
}

function buildCapPolygonMm(
  pileCount: PileCapCount,
  lxMm: number,
  lyMm: number,
  spacingXMm: number,
  rOffMm: number
): [number, number][] {
  if (pileCount === 3) {
    // 6-vertex truncated equilateral triangle with exact 120° rotational symmetry
    const yTop = spacingXMm / Math.sqrt(3) + rOffMm;
    const xHalfTop = rOffMm / Math.sqrt(3);
    const basePts: [number, number][] = [
      [-xHalfTop, yTop],
      [xHalfTop, yTop],
    ];
    const pts: [number, number][] = [];
    for (const deg of [0, -120, -240]) {
      const rad = (deg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      for (const [bx, by] of basePts) {
        pts.push([bx * c - by * s, bx * s + by * c]);
      }
    }
    return pts;
  }
  const hx = lxMm / 2;
  const hy = lyMm / 2;
  return [
    [-hx, -hy],
    [hx, -hy],
    [hx, hy],
    [-hx, hy],
  ];
}

export function analyzePileCap(inputs: PileCapInputs): PileCapResult {
  const blockReasons: string[] = [];
  const warnings: string[] = [];

  // 1. Mandatory geotechnical allowable pile working load & GI provenance (Fail-Closed)
  if (
    inputs.pileAllowableLoadKN === null ||
    typeof inputs.pileAllowableLoadKN !== 'number' ||
    !Number.isFinite(inputs.pileAllowableLoadKN) ||
    inputs.pileAllowableLoadKN <= 0
  ) {
    blockReasons.push(
      '必須明確輸入單樁容許承載力 P_allow (kN)（依據 CoP Foundations 2017 Ch. 5；嚴禁靜默補入預設值）。/ Explicit allowable working pile load P_allow (kN) is required (no silent default).'
    );
  }
  if (typeof inputs.pileProvenanceNote !== 'string' || !inputs.pileProvenanceNote.trim()) {
    blockReasons.push(
      '必須填寫樁基岩土依據 / GI 或試樁參考（CoP Foundations 2017 Cl. 2.7 & Ch. 5）。/ Geotechnical / pile-test provenance reference is required.'
    );
  }

  // 2. Numeric & geometry validation
  const positiveFields: [string, number][] = [
    ['pileDiaMm', inputs.pileDiaMm],
    ['pileSpacingXMm', inputs.pileSpacingXMm],
    ['thicknessMm', inputs.thicknessMm],
    ['colCxMm', inputs.colCxMm],
    ['colCyMm', inputs.colCyMm],
    ['coverMm', inputs.coverMm],
    ['barDiaXMm', inputs.barDiaXMm],
    ['barCountX', inputs.barCountX],
  ];
  if (inputs.pileCount === 4) {
    positiveFields.push(
      ['pileSpacingYMm', inputs.pileSpacingYMm],
      ['barDiaYMm', inputs.barDiaYMm],
      ['barCountY', inputs.barCountY]
    );
  }
  for (const [name, val] of positiveFields) {
    if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
      blockReasons.push(`參數 ${name} 必須為有效正數。/ Parameter ${name} must be a finite positive number.`);
    }
  }
  if (!Number.isFinite(inputs.edgeClearanceMm) || inputs.edgeClearanceMm < 0) {
    blockReasons.push('樁邊保護距須 >= 0 mm。/ Edge clearance beyond pile face must be >= 0 mm.');
  }
  if (inputs.edgeClearanceMm < 150 && inputs.edgeClearanceMm >= 0) {
    warnings.push(
      `樁邊保護距 ${inputs.edgeClearanceMm.toFixed(0)} mm 小於香港常規最小值 150 mm，須覆核樁位施工偏差（CoP Foundations 2017 Cl. 5.3 / HKCP Cl. 6.7.3.1）。`
    );
  }

  const spacingX = inputs.pileSpacingXMm;
  const spacingY = inputs.pileCount === 4 ? inputs.pileSpacingYMm : inputs.pileSpacingXMm;
  const phi = inputs.pileDiaMm;

  if (spacingX <= phi) {
    blockReasons.push(
      `X 向樁心距 Lx (${spacingX} mm) 必須大於樁徑 φ (${phi} mm)，否則基樁重疊。/ Pile spacing Lx must exceed pile diameter φ.`
    );
  }
  if (inputs.pileCount === 4 && spacingY <= phi) {
    blockReasons.push(
      `Y 向樁心距 Ly (${spacingY} mm) 必須大於樁徑 φ (${phi} mm)，否則基樁重疊。/ Pile spacing Ly must exceed pile diameter φ.`
    );
  }

  // 2-pile cap cannot resist out-of-plane moment My without tie beams
  if (inputs.pileCount === 2 && (Math.abs(inputs.mySlsKNm) > 1e-3 || Math.abs(inputs.myUlsKNm) > 1e-3)) {
    blockReasons.push(
      '兩樁承台沿 Y 向（單排樁面外）無法單獨抵抗彎矩 My，必須配合地梁（Ground Tie Beam）承受；請將 My 設為 0 或改選 3/4 樁承台。/ A 2-pile cap cannot resist out-of-plane moment My without ground tie beams; set My = 0 or select a 3/4-pile cap.'
    );
  }

  // Effective depths (conservative upper layer of bottom orthogonal bars for 3/4-pile, matching CH7 7.2.4)
  const dOuterMm = inputs.thicknessMm - inputs.coverMm - inputs.barDiaXMm / 2;
  const dInnerMm =
    inputs.pileCount === 2
      ? dOuterMm
      : inputs.thicknessMm - inputs.coverMm - inputs.barDiaXMm - inputs.barDiaYMm / 2;
  const dDesignMm = inputs.pileCount === 2 ? dOuterMm : dInnerMm;

  if (dDesignMm <= 100) {
    blockReasons.push(
      `承台有效深度 d = ${dDesignMm.toFixed(1)} mm 過小（須 > 100 mm），請加大承台總高 h。/ Effective depth d must exceed 100 mm.`
    );
  }

  // Cap plan geometry & pile coordinates
  const rOffMm = phi / 2 + inputs.edgeClearanceMm;
  let capLxMm: number;
  let capLyMm: number;
  let planAreaM2: number;
  let pileCoords: { id: string; xMm: number; yMm: number }[];

  if (inputs.pileCount === 2) {
    capLxMm = spacingX + 2 * rOffMm;
    capLyMm = Math.max(2 * rOffMm, inputs.colCyMm + 200);
    planAreaM2 = (capLxMm * capLyMm) / 1e6;
    pileCoords = [
      { id: 'P1', xMm: -spacingX / 2, yMm: 0 },
      { id: 'P2', xMm: +spacingX / 2, yMm: 0 },
    ];
  } else if (inputs.pileCount === 3) {
    const hTri = (spacingX * Math.sqrt(3)) / 2;
    capLxMm = spacingX + 2 * rOffMm;
    capLyMm = hTri + 2 * rOffMm;
    // Exact area of truncated equilateral triangle: (sqrt(3)/4)*(L + 2*sqrt(3)*rOff)^2 - sqrt(3)*rOff^2
    const sFullMm = spacingX + 2 * Math.sqrt(3) * rOffMm;
    planAreaM2 = ((Math.sqrt(3) / 4) * sFullMm * sFullMm - Math.sqrt(3) * rOffMm * rOffMm) / 1e6;
    pileCoords = [
      { id: 'P1', xMm: 0, yMm: spacingX / Math.sqrt(3) },
      { id: 'P2', xMm: -spacingX / 2, yMm: -spacingX / (2 * Math.sqrt(3)) },
      { id: 'P3', xMm: +spacingX / 2, yMm: -spacingX / (2 * Math.sqrt(3)) },
    ];
  } else {
    capLxMm = spacingX + 2 * rOffMm;
    capLyMm = spacingY + 2 * rOffMm;
    planAreaM2 = (capLxMm * capLyMm) / 1e6;
    pileCoords = [
      { id: 'P1', xMm: -spacingX / 2, yMm: +spacingY / 2 },
      { id: 'P2', xMm: +spacingX / 2, yMm: +spacingY / 2 },
      { id: 'P3', xMm: -spacingX / 2, yMm: -spacingY / 2 },
      { id: 'P4', xMm: +spacingX / 2, yMm: -spacingY / 2 },
    ];
  }

  if (inputs.colCxMm >= capLxMm || inputs.colCyMm >= capLyMm) {
    blockReasons.push('柱截面不得大於或等於承台平面尺寸。/ Column dimensions must fit inside the pile cap.');
  }

  const spacingRatioX = spacingX / phi;
  const spacingRatioY = spacingY / phi;
  const maxSpacingRatio = inputs.pileCount === 4 ? Math.max(spacingRatioX, spacingRatioY) : spacingRatioX;
  const wideSpacingTriggered = maxSpacingRatio > 3.0 + 1e-9;

  if (spacingRatioX < 2.5 || (inputs.pileCount === 4 && spacingRatioY < 2.5)) {
    warnings.push(
      `樁心距比 L/φ = ${Math.min(spacingRatioX, spacingRatioY).toFixed(2)} < 2.5，請依 CoP Foundations 2017 Cl. 5.3.2 核對最小樁距與群樁折減。`
    );
  }

  // Cap self-weight & total SLS / ULS vertical loads
  const capSelfWeightKN = GAMMA_CONCRETE * planAreaM2 * (inputs.thicknessMm / 1000);
  const nSlsColKN = inputs.gkKN + inputs.qkKN;
  const nUlsColKN = 1.4 * inputs.gkKN + 1.6 * inputs.qkKN;
  const nSlsTotalKN = nSlsColKN + (inputs.includeCapSelfWeight ? capSelfWeightKN : 0);
  const nUlsTotalKN = nUlsColKN + (inputs.includeCapSelfWeight ? 1.4 * capSelfWeightKN : 0);

  if (nSlsTotalKN <= 0 || nUlsTotalKN <= 0) {
    blockReasons.push('總豎向荷載必須大於 0（本模組僅適用於受壓柱樁承台）。/ Total vertical load must be positive.');
  }

  // Rigid-cap pile reactions: P_i = N/n + Mx * x_i / sum(x^2) + My * y_i / sum(y^2)
  const sumX2Mm2 = pileCoords.reduce((acc, p) => acc + p.xMm * p.xMm, 0);
  const sumY2Mm2 = pileCoords.reduce((acc, p) => acc + p.yMm * p.yMm, 0);
  const pAllow = inputs.pileAllowableLoadKN ?? 0;

  const piles: PilePoint[] = pileCoords.map((p) => {
    const slsKN =
      nSlsTotalKN / pileCoords.length +
      (sumX2Mm2 > 0 ? (inputs.mxSlsKNm * 1000 * p.xMm) / sumX2Mm2 : 0) +
      (sumY2Mm2 > 0 ? (inputs.mySlsKNm * 1000 * p.yMm) / sumY2Mm2 : 0);
    const ulsKN =
      nUlsTotalKN / pileCoords.length +
      (sumX2Mm2 > 0 ? (inputs.mxUlsKNm * 1000 * p.xMm) / sumX2Mm2 : 0) +
      (sumY2Mm2 > 0 ? (inputs.myUlsKNm * 1000 * p.yMm) / sumY2Mm2 : 0);
    const slsUtil = pAllow > 0 ? slsKN / pAllow : Infinity;
    return { ...p, slsKN, ulsKN, slsUtil };
  });

  const pSlsMaxKN = Math.max(...piles.map((p) => p.slsKN));
  const pSlsMinKN = Math.min(...piles.map((p) => p.slsKN));
  const pUlsMaxKN = Math.max(...piles.map((p) => p.ulsKN));
  const pUlsMinKN = Math.min(...piles.map((p) => p.ulsKN));
  const slsUtilMax = pAllow > 0 ? pSlsMaxKN / pAllow : Infinity;
  const tensionPileDetected = pSlsMinKN < -1e-6 || pUlsMinKN < -1e-6;
  const equilibriumResidualKN = Math.abs(piles.reduce((a, p) => a + p.ulsKN, 0) - nUlsTotalKN);

  if (tensionPileDetected) {
    blockReasons.push(
      `檢出受拉拔基樁（P_min,SLS = ${pSlsMinKN.toFixed(1)} kN, P_min,ULS = ${pUlsMinKN.toFixed(1)} kN < 0）：簡單受壓桁架模型不適用，須另行設計抗拔樁與承台頂面受拉鋼筋。/ Tension/uplift pile detected (P_min < 0): compression-only truss analogy is invalid; tension pile & top steel design required.`
    );
  }

  const polygonMm = buildCapPolygonMm(inputs.pileCount, capLxMm, capLyMm, spacingX, rOffMm);

  // Return Fail-Closed BLOCKED skeleton if any precondition failed
  if (blockReasons.length > 0) {
    return {
      valid: false,
      blocked: true,
      blockReasons,
      warnings,
      geometry: {
        pileCount: inputs.pileCount,
        capLxMm,
        capLyMm,
        planAreaM2,
        capSelfWeightKN,
        dOuterMm,
        dInnerMm,
        dDesignMm,
        spacingRatioX,
        spacingRatioY,
        maxSpacingRatio,
        wideSpacingTriggered,
        polygonMm,
      },
      loads: {
        nSlsColKN,
        nUlsColKN,
        nSlsTotalKN,
        nUlsTotalKN,
        piles,
        pSlsMaxKN,
        pSlsMinKN,
        pUlsMaxKN,
        pUlsMinKN,
        slsUtilMax,
        tensionPileDetected,
        equilibriumResidualKN,
      },
      truss: {
        methodLabel: 'Truss Analogy (BLOCKED)',
        fyMPa: fyFromGrade(inputs.steelGrade),
        tensionPerChordXKN: NaN,
        tensionTotalXKN: NaN,
        tensionPerChordYKN: NaN,
        tensionTotalYKN: NaN,
        bendingMomentFaceXKNm: NaN,
        strutAngleDeg: NaN,
        asReqXMm2: NaN,
        asReqYMm2: NaN,
        asMinXMm2: NaN,
        asMinYMm2: NaN,
        asMaxXMm2: NaN,
        asProvXMm2: NaN,
        asProvYMm2: NaN,
        asEffXMm2: NaN,
        asEffYMm2: NaN,
        rhoGrossXPct: NaN,
        utilX: NaN,
        utilY: NaN,
        anchorageLengthMm: NaN,
        availableStraightOverhangMm: NaN,
        bendUpHookRequired: true,
      },
      shear: {
        u0Mm: NaN,
        vMaxAppliedMPa: NaN,
        vMaxAllowMPa: NaN,
        colFaceUtil: NaN,
        avXMm: NaN,
        avYMm: NaN,
        bvXMm: NaN,
        bvYMm: NaN,
        vDesignXKN: NaN,
        vDesignYKN: NaN,
        vAppliedXMPa: NaN,
        vAppliedYMPa: NaN,
        rhoShearXPct: NaN,
        depthFactor: NaN,
        vcBaseXMPa: NaN,
        vcBaseYMPa: NaN,
        enhFactorX: NaN,
        enhFactorY: NaN,
        vcEnhXMPa: NaN,
        vcEnhYMPa: NaN,
        vcEffXMPa: NaN,
        vcEffYMPa: NaN,
        shearUtilX: NaN,
        shearUtilY: NaN,
        governingShearDir: 'X',
        punchingRequired: wideSpacingTriggered,
        u1Mm: NaN,
        vPunchKN: NaN,
        v1MPa: NaN,
        vcPunchMPa: NaN,
        punchingUtil: NaN,
      },
      verdicts: {
        slsPileLoad: 'BLOCKED',
        trussFlexureX: 'BLOCKED',
        trussFlexureY: 'BLOCKED',
        colFaceShear: 'BLOCKED',
        criticalSectionShear: 'BLOCKED',
        punchingShear: 'BLOCKED',
        anchorageDetailing: 'BLOCKED',
        pileGeotechCapacity: 'NOT_ASSESSED',
        groupSettlementLateral: 'NOT_ASSESSED',
        overall: 'BLOCKED',
      },
      steps: [],
    };
  }

  // ===================== 3. TRUSS ANALOGY & FLEXURE (Cl. 6.7.3.1–6.7.3.2) =====================
  const fy = fyFromGrade(inputs.steelGrade);
  const alphaMin = Math.max((40 * Math.pow(inputs.fcu, 2 / 3)) / fy, 1.0); // Table 9.1 Note 2
  const minSteelFrac = (fy === 250 ? 0.0024 : 0.0013) * alphaMin;

  let tensionPerChordXKN: number;
  let tensionTotalXKN: number;
  let tensionPerChordYKN: number;
  let tensionTotalYKN: number;
  let vDesignXKN: number;
  let vDesignYKN: number;
  let bvXMm: number;
  let bvYMm: number;
  let avXMm: number;
  let avYMm: number;
  let strutHorizDistMm: number;
  let bendingMomentFaceXKNm: number;
  let methodLabel: string;

  if (inputs.pileCount === 2) {
    methodLabel = '2-Pile Truss Analogy (T = P_max·L / 2d = F·L / 4d)';
    vDesignXKN = Math.max(piles[0].ulsKN, piles[1].ulsKN);
    vDesignYKN = 0;
    tensionPerChordXKN = (vDesignXKN * (spacingX / 2)) / dDesignMm;
    tensionTotalXKN = tensionPerChordXKN;
    tensionPerChordYKN = 0;
    tensionTotalYKN = 0;
    bvXMm = capLyMm;
    bvYMm = capLxMm;
    avXMm = (spacingX - inputs.colCxMm - phi) / 2 + 0.2 * phi;
    avYMm = 0;
    strutHorizDistMm = spacingX / 2;
    bendingMomentFaceXKNm = (vDesignXKN * Math.max(0, spacingX / 2 - inputs.colCxMm / 2)) / 1000;
  } else if (inputs.pileCount === 3) {
    methodLabel = '3-Pile Equilateral Truss (T_band = P_max·L / 3d = F·L / 9d)';
    vDesignXKN = pUlsMaxKN;
    vDesignYKN = 0;
    // Per perimeter band connecting adjacent piles: T = P_max * L / (3 d) (= F*L / (9 d) concentric)
    tensionPerChordXKN = (pUlsMaxKN * spacingX) / (3 * dDesignMm);
    tensionTotalXKN = tensionPerChordXKN;
    tensionPerChordYKN = 0;
    tensionTotalYKN = 0;
    // Cut at 0.2φ inside inner face of governing top pile: y_cut = L/sqrt(3) - 0.3φ
    const cEq = (inputs.colCxMm + inputs.colCyMm) / 2;
    avXMm = spacingX / Math.sqrt(3) - cEq / 2 - 0.3 * phi;
    avYMm = avXMm;
    // Exact horizontal width of 3-pile cap at y_cut = L/sqrt(3) - 0.3φ
    bvXMm = (2 * (2 * rOffMm + 0.3 * phi)) / Math.sqrt(3);
    bvYMm = bvXMm;
    strutHorizDistMm = spacingX / Math.sqrt(3);
    bendingMomentFaceXKNm = (pUlsMaxKN * Math.max(0, spacingX / Math.sqrt(3) - cEq / 2)) / 1000;
  } else {
    methodLabel = '4-Pile Orthogonal Truss (T_chord = V_side·L / 4d = F·L / 8d)';
    // Side pairs: left (-X) = P1+P3, right (+X) = P2+P4; top (+Y) = P1+P2, bottom (-Y) = P3+P4
    const vLeft = piles[0].ulsKN + piles[2].ulsKN;
    const vRight = piles[1].ulsKN + piles[3].ulsKN;
    const vTop = piles[0].ulsKN + piles[1].ulsKN;
    const vBot = piles[2].ulsKN + piles[3].ulsKN;
    vDesignXKN = Math.max(vLeft, vRight);
    vDesignYKN = Math.max(vTop, vBot);
    // Total tie across full cap width = V_side * (L/2) / d; per chord (2 chords) = total / 2 = F*L/(8d) when concentric
    tensionTotalXKN = (vDesignXKN * (spacingX / 2)) / dDesignMm;
    tensionPerChordXKN = tensionTotalXKN / 2;
    tensionTotalYKN = (vDesignYKN * (spacingY / 2)) / dDesignMm;
    tensionPerChordYKN = tensionTotalYKN / 2;
    bvXMm = capLyMm;
    bvYMm = capLxMm;
    avXMm = (spacingX - inputs.colCxMm - phi) / 2 + 0.2 * phi;
    avYMm = (spacingY - inputs.colCyMm - phi) / 2 + 0.2 * phi;
    strutHorizDistMm = Math.hypot(spacingX / 2, spacingY / 2);
    bendingMomentFaceXKNm = (vDesignXKN * Math.max(0, spacingX / 2 - inputs.colCxMm / 2)) / 1000;
  }

  const strutAngleDeg = (Math.atan2(dDesignMm, Math.max(1, strutHorizDistMm)) * 180) / Math.PI;
  if (strutAngleDeg < 30 || strutAngleDeg > 65) {
    warnings.push(
      `斜壓桿傾角 θ = ${strutAngleDeg.toFixed(1)}° 超出一般建議範圍（30°–65°），請檢討承台厚度或採 Cl. 6.9 精細壓拉桿分析。`
    );
  }

  const asReqXMm2 = (tensionTotalXKN * 1000) / (0.87 * fy);
  const asReqYMm2 = inputs.pileCount === 4 ? (tensionTotalYKN * 1000) / (0.87 * fy) : 0;

  // Minimum & maximum gross steel area (Table 9.1 Note 2)
  const bandRefWidthXMm = inputs.pileCount === 3 ? Math.min(bvXMm, 3 * phi) : capLyMm;
  const asMinXMm2 = minSteelFrac * bandRefWidthXMm * inputs.thicknessMm;
  const asMinYMm2 = inputs.pileCount === 4 ? minSteelFrac * capLxMm * inputs.thicknessMm : 0;
  const asMaxXMm2 = 0.04 * capLyMm * inputs.thicknessMm;

  const asProvXMm2 = inputs.barCountX * ((Math.PI * inputs.barDiaXMm ** 2) / 4);
  const asProvYMm2 =
    inputs.pileCount === 4 ? inputs.barCountY * ((Math.PI * inputs.barDiaYMm ** 2) / 4) : 0;

  // Cl. 6.7.3.1 wide-spacing band concentration rule: when L/φ > 3, only steel within 1.5φ of pile centres acts as tension tie.
  // Clip each pile's ±1.5φ band against the cap edge (rOffMm) and cap centreline (spacing/2) so the unenhanced middle gap (L - 3φ) is preserved.
  const bandWidthXMm =
    inputs.pileCount === 4
      ? 2 * (Math.min(rOffMm, 1.5 * phi) + Math.min(spacingY / 2, 1.5 * phi))
      : Math.min(bvXMm, 3 * phi);
  const bandWidthYMm =
    inputs.pileCount === 4
      ? 2 * (Math.min(rOffMm, 1.5 * phi) + Math.min(spacingX / 2, 1.5 * phi))
      : Math.min(bvYMm, 3 * phi);
  const tieEfficiencyX =
    wideSpacingTriggered && !inputs.concentrateBarsInPileBands && inputs.pileCount === 4
      ? bandWidthXMm / bvXMm
      : 1.0;
  const tieEfficiencyY =
    wideSpacingTriggered && !inputs.concentrateBarsInPileBands && inputs.pileCount === 4
      ? bandWidthYMm / bvYMm
      : 1.0;

  const asEffXMm2 = asProvXMm2 * tieEfficiencyX;
  const asEffYMm2 = asProvYMm2 * tieEfficiencyY;
  const asDesignXMm2 = Math.max(asReqXMm2, asMinXMm2);
  const asDesignYMm2 = inputs.pileCount === 4 ? Math.max(asReqYMm2, asMinYMm2) : 0;
  const utilX = asEffXMm2 > 0 ? asDesignXMm2 / asEffXMm2 : Infinity;
  const utilY = inputs.pileCount === 4 ? (asEffYMm2 > 0 ? asDesignYMm2 / asEffYMm2 : Infinity) : 0;
  const rhoGrossXPct = (100 * asProvXMm2) / (bandRefWidthXMm * inputs.thicknessMm);

  if (wideSpacingTriggered && !inputs.concentrateBarsInPileBands && inputs.pileCount === 4) {
    warnings.push(
      `樁心距 L/φ = ${maxSpacingRatio.toFixed(2)} > 3.0 且未勾選「集中於樁心 1.5φ 範圍內」：依 Cl. 6.7.3.1 僅 ${(tieEfficiencyX * 100).toFixed(1)}% 底筋計入桁架拉力帶。`
    );
  }

  // Cl. 8.4.4 / Table 8.4 full tension anchorage beyond pile centreline (Type 2 deformed β = 0.50, fcu cap 60 MPa)
  const betaBond = fy === 250 ? 0.28 : 0.5;
  const fbuMPa = betaBond * Math.sqrt(Math.min(inputs.fcu, 60));
  const anchorageLengthMm = Math.ceil((((0.87 * fy) / (4 * fbuMPa)) * inputs.barDiaXMm) / 10) * 10;
  const availableStraightOverhangMm = Math.max(0, rOffMm - inputs.coverMm);
  const bendUpHookRequired = availableStraightOverhangMm < anchorageLengthMm;

  // ===================== 4. SHEAR CHECKS (Cl. 6.7.3.3 & Fig. 6.19) =====================
  // (1) Column-face maximum shear stress
  const u0Mm = 2 * (inputs.colCxMm + inputs.colCyMm);
  const vMaxAppliedMPa = (nUlsColKN * 1000) / (u0Mm * dDesignMm);
  const vMaxAllowMPa = Math.min(0.8 * Math.sqrt(inputs.fcu), 7.0);
  const colFaceUtil = vMaxAppliedMPa / vMaxAllowMPa;

  // (2) Critical section at 0.2φ inside pile face
  const rhoShearXPct = (100 * asProvXMm2) / (bvXMm * dDesignMm);
  const vcResX = vcTable63NoLinks(rhoShearXPct, dDesignMm, inputs.fcu);
  const vcBaseXMPa = vcResX.vcMPa;
  const shearEnhNumerator = inputs.pileCount === 2 ? 2.0 : 1.5; // Beam-type 2-pile vs slab-type 3/4-pile (CH7 p.16)
  const avXClamped = Math.max(1, avXMm);
  const enhFactorX = avXMm > 0 ? Math.max(1.0, (shearEnhNumerator * dDesignMm) / avXClamped) : 1.0;
  const vcEnhXMPa = Math.min(vMaxAllowMPa, vcBaseXMPa * enhFactorX);
  // Wide spacing > 3φ: enhancement restricted to 3φ strips centred on each pile (Cl. 6.7.3.3)
  const vcEffXMPa =
    wideSpacingTriggered && inputs.pileCount === 4
      ? (bandWidthXMm * vcEnhXMPa + Math.max(0, bvXMm - bandWidthXMm) * vcBaseXMPa) / bvXMm
      : vcEnhXMPa;
  const vAppliedXMPa = avXMm <= 0 ? 0 : (vDesignXKN * 1000) / (bvXMm * dDesignMm);
  const shearUtilX = vcEffXMPa > 0 ? vAppliedXMPa / vcEffXMPa : Infinity;

  let vcBaseYMPa = vcBaseXMPa;
  let enhFactorY = 1.0;
  let vcEnhYMPa = vcEnhXMPa;
  let vcEffYMPa = vcEffXMPa;
  let vAppliedYMPa = 0;
  let shearUtilY = 0;

  if (inputs.pileCount === 4) {
    const rhoShearYPct = (100 * asProvYMm2) / (bvYMm * dDesignMm);
    vcBaseYMPa = vcTable63NoLinks(rhoShearYPct, dDesignMm, inputs.fcu).vcMPa;
    const avYClamped = Math.max(1, avYMm);
    enhFactorY = avYMm > 0 ? Math.max(1.0, (1.5 * dDesignMm) / avYClamped) : 1.0;
    vcEnhYMPa = Math.min(vMaxAllowMPa, vcBaseYMPa * enhFactorY);
    vcEffYMPa = wideSpacingTriggered
      ? (bandWidthYMm * vcEnhYMPa + Math.max(0, bvYMm - bandWidthYMm) * vcBaseYMPa) / bvYMm
      : vcEnhYMPa;
    vAppliedYMPa = avYMm <= 0 ? 0 : (vDesignYKN * 1000) / (bvYMm * dDesignMm);
    shearUtilY = vcEffYMPa > 0 ? vAppliedYMPa / vcEffYMPa : Infinity;
  }

  const governingShearDir: 'X' | 'Y' = inputs.pileCount === 4 && shearUtilY > shearUtilX ? 'Y' : 'X';

  // (3) 1.5d Punching Shear around column (required ONLY when L/φ > 3 per Cl. 6.7.3.3)
  const punchingRequired = wideSpacingTriggered;
  const u1Mm = 2 * (inputs.colCxMm + inputs.colCyMm) + 12 * dDesignMm;
  const halfPx = inputs.colCxMm / 2 + 1.5 * dDesignMm;
  const halfPy = inputs.colCyMm / 2 + 1.5 * dDesignMm;
  // Cl. 6.7.3.3 linear interpolation across ±0.3φ (0.2φ inside inner/outer pile faces)
  const vPunchKN = piles.reduce((acc, p) => {
    const delta = Math.max(Math.abs(p.xMm) - halfPx, Math.abs(p.yMm) - halfPy);
    const frac = Math.min(1, Math.max(0, (delta + 0.3 * phi) / (0.6 * phi)));
    return acc + frac * p.ulsKN;
  }, 0);
  const rhoAvgPunchPct =
    inputs.pileCount === 4
      ? 0.5 * ((100 * asProvXMm2) / (capLyMm * dDesignMm) + (100 * asProvYMm2) / (capLxMm * dDesignMm))
      : rhoShearXPct;
  const vcPunchMPa = vcTable63NoLinks(rhoAvgPunchPct, dDesignMm, inputs.fcu).vcMPa;
  const v1MPa = punchingRequired ? (vPunchKN * 1000) / (u1Mm * dDesignMm) : 0;
  const punchingUtil = punchingRequired && vcPunchMPa > 0 ? v1MPa / vcPunchMPa : 0;

  // ===================== 5. VERDICTS =====================
  const slsPileLoad = statusFromRatio(slsUtilMax);
  const trussFlexureX =
    asProvXMm2 > asMaxXMm2 ? 'FAIL' : statusFromRatio(utilX);
  const trussFlexureY: PileCapVerdict =
    inputs.pileCount === 4 ? statusFromRatio(utilY) : 'NOT_ASSESSED';
  const colFaceShear = statusFromRatio(colFaceUtil);
  const criticalSectionShear = statusFromRatio(Math.max(shearUtilX, shearUtilY));
  const punchingShear: PileCapVerdict = punchingRequired ? statusFromRatio(punchingUtil) : 'PASS';
  const anchorageDetailing: PileCapVerdict = bendUpHookRequired ? 'WARN' : 'PASS';
  const pileGeotechCapacity: PileCapVerdict = 'NOT_ASSESSED';
  const groupSettlementLateral: PileCapVerdict = 'NOT_ASSESSED';

  const assessedVerdicts: PileCapVerdict[] = [
    slsPileLoad,
    trussFlexureX,
    ...(inputs.pileCount === 4 ? [trussFlexureY] : []),
    colFaceShear,
    criticalSectionShear,
    ...(punchingRequired ? [punchingShear] : []),
  ];
  const overall: PileCapVerdict = assessedVerdicts.includes('FAIL')
    ? 'FAIL'
    : assessedVerdicts.includes('WARN') || warnings.length > 0
    ? 'WARN'
    : 'PASS';

  // ===================== 6. TRACEABLE HK BD CoP STEPS =====================
  const steps: PileCapStep[] = [
    {
      stepId: 'pc.sls.piles',
      category: 'LOAD',
      titleZh: 'SLS 基樁工作荷載分布與容許承載力檢核',
      titleEn: 'SLS Rigid-Cap Pile Reactions vs Allowable Working Load',
      symbol: 'P_{SLS,max} / P_{allow}',
      valueText: `${pSlsMaxKN.toFixed(1)} / ${pAllow.toFixed(1)} kN (${(slsUtilMax * 100).toFixed(1)}%)`,
      formulaLatex: 'P_{i,SLS} = \\frac{N_{SLS}}{n} + \\frac{M_{x,SLS}\\,x_i}{\\sum x_j^2} + \\frac{M_{y,SLS}\\,y_i}{\\sum y_j^2} \\le P_{allow}',
      substitutionLatex: `N_{SLS}=${nSlsTotalKN.toFixed(1)}\\text{ kN}\\;(${inputs.includeCapSelfWeight ? `\\text{incl. }SW=${capSelfWeightKN.toFixed(1)}` : '\\text{SW excl.}'}) \\Rightarrow P_{max}=${pSlsMaxKN.toFixed(1)}\\text{ kN},\\; P_{min}=${pSlsMinKN.toFixed(1)}\\text{ kN} ${pSlsMaxKN <= pAllow ? '\\le' : '>'} ${pAllow.toFixed(0)}\\text{ kN}`,
      verdict: slsPileLoad,
      clauseRef: 'CoP Foundations 2017 Ch. 5 & Concrete CoP Cl. 6.7.3.1',
      printedPage: 'Fnd. Ch.5 / Conc. p.98',
      pdfPage: 112,
      codeUrl: `${FOUNDATIONS_COP_URL}`,
      noteZh: `岩土依據：${inputs.pileProvenanceNote}；所有基樁均受壓（P_min = ${pSlsMinKN.toFixed(1)} kN >= 0），平衡殘差 = ${equilibriumResidualKN.toExponential(1)} kN。`,
      noteEn: `GI/Pile basis: ${inputs.pileProvenanceNote}; all piles in compression (P_min >= 0), equilibrium residual = ${equilibriumResidualKN.toExponential(1)} kN.`,
    },
    {
      stepId: 'pc.truss.tension',
      category: 'FLEXURE',
      titleZh: '桁架類比拉力與底面受拉鋼筋設計',
      titleEn: 'Truss Analogy Tie Force & Bottom Tension Reinforcement',
      symbol: 'A_{s,req} / A_{s,prov}',
      valueText: `${asReqXMm2.toFixed(0)} / ${asEffXMm2.toFixed(0)} mm² (T = ${tensionPerChordXKN.toFixed(1)} kN/chord)`,
      formulaLatex:
        inputs.pileCount === 4
          ? 'T_{chord} = \\frac{F_u L}{8 d},\\quad A_{s,req,total} = \\frac{2\\,T_{chord}}{0.87 f_y}'
          : inputs.pileCount === 3
          ? 'T_{band} = \\frac{F_u L}{9 d} = \\frac{P_{max} L}{3 d},\\quad A_{s,req} = \\frac{T_{band}}{0.87 f_y}'
          : 'T = \\frac{F_u L}{4 d} = \\frac{P_{max} L}{2 d},\\quad A_{s,req} = \\frac{T}{0.87 f_y}',
      substitutionLatex: `d=${dDesignMm.toFixed(1)}\\text{ mm},\\; T_{total}=${tensionTotalXKN.toFixed(1)}\\text{ kN} \\Rightarrow A_{s,req}=${asReqXMm2.toFixed(0)}\\text{ mm}^2\\;(\\min ${asMinXMm2.toFixed(0)}) ${asDesignXMm2 <= asEffXMm2 ? '\\le' : '>'} A_{s,eff}=${asEffXMm2.toFixed(0)}\\text{ mm}^2\\;(\\rho=${rhoGrossXPct.toFixed(3)}\\%)`,
      verdict: inputs.pileCount === 4 && utilY > utilX ? trussFlexureY : trussFlexureX,
      clauseRef: 'CoP Concrete 2013 Cl. 6.7.3.1–6.7.3.2 & Table 9.1',
      printedPage: 'p.98, 136',
      pdfPage: 112,
      codeUrl: `${CONCRETE_COP_URL}#page=112`,
      noteZh: `${methodLabel}；斜壓桿傾角 θ = ${strutAngleDeg.toFixed(1)}°；柱面彎矩法對照 M_face = ${bendingMomentFaceXKNm.toFixed(1)} kN·m。${inputs.pileCount === 4 ? `Y 向配筋 ${inputs.barCountY}T${inputs.barDiaYMm} (${asEffYMm2.toFixed(0)} vs ${asReqYMm2.toFixed(0)} mm²)。` : ''}`,
      noteEn: `${methodLabel}; strut angle theta = ${strutAngleDeg.toFixed(1)} deg; column-face bending ref M_face = ${bendingMomentFaceXKNm.toFixed(1)} kNm.`,
    },
    {
      stepId: 'pc.shear.colface',
      category: 'SHEAR',
      titleZh: '柱周面最大剪應力檢核',
      titleEn: 'Maximum Shear Stress at Column Perimeter (u0)',
      symbol: 'v_{max} / v_{allow}',
      valueText: `${vMaxAppliedMPa.toFixed(3)} / ${vMaxAllowMPa.toFixed(3)} MPa`,
      formulaLatex: 'v_{max} = \\frac{F_u}{2(c_x + c_y)\\,d} \\le \\min\\!\\left(0.8\\sqrt{f_{cu}},\\; 7.0\\text{ MPa}\\right)',
      substitutionLatex: `v_{max} = \\frac{${nUlsColKN.toFixed(1)}\\times 10^3}{${u0Mm.toFixed(0)}\\times ${dDesignMm.toFixed(1)}} = ${vMaxAppliedMPa.toFixed(3)}\\text{ MPa} ${vMaxAppliedMPa <= vMaxAllowMPa ? '\\le' : '>'} ${vMaxAllowMPa.toFixed(3)}\\text{ MPa}`,
      verdict: colFaceShear,
      clauseRef: 'CoP Concrete 2013 Cl. 6.7.3.3 & Cl. 6.1.5.6 (Eq. 6.42)',
      printedPage: 'p.71, 98',
      pdfPage: 112,
      codeUrl: `${CONCRETE_COP_URL}#page=112`,
      noteZh: '依香港《混凝土作業守則》Cl. 6.1.2.5 / 6.1.5.6，混凝土剪壓上限為 min(0.8√fcu, 7.0 MPa)。',
      noteEn: 'Per HK Concrete CoP Cl. 6.1.2.5 / 6.1.5.6, maximum shear ceiling is min(0.8*sqrt(fcu), 7.0 MPa).',
    },
    {
      stepId: 'pc.shear.critical',
      category: 'SHEAR',
      titleZh: '臨界剪力截面檢核（樁內緣入內 0.2φ · Fig. 6.19）',
      titleEn: 'Critical Section Shear at 0.2φ Inside Pile Face (Fig. 6.19)',
      symbol: 'v / v_{c,eff}',
      valueText: `${(governingShearDir === 'Y' ? vAppliedYMPa : vAppliedXMPa).toFixed(3)} / ${(governingShearDir === 'Y' ? vcEffYMPa : vcEffXMPa).toFixed(3)} MPa`,
      formulaLatex:
        inputs.pileCount === 2
          ? 'a_v = \\frac{L - c_x - \\phi}{2} + 0.2\\phi,\\quad v_{c,enh} = v_c \\max\\!\\left(\\frac{2.0 d}{a_v}, 1.0\\right)'
          : 'a_v = \\text{dist}(\\text{col face},\\; 0.2\\phi\\text{ inside pile}),\\quad v_{c,enh} = v_c \\max\\!\\left(\\frac{1.5 d}{a_v}, 1.0\\right)',
      substitutionLatex: `a_v=${(governingShearDir === 'Y' ? avYMm : avXMm).toFixed(1)}\\text{ mm},\\; v_c=${(governingShearDir === 'Y' ? vcBaseYMPa : vcBaseXMPa).toFixed(3)}\\text{ MPa} \\Rightarrow v_{c,eff}=${(governingShearDir === 'Y' ? vcEffYMPa : vcEffXMPa).toFixed(3)}\\text{ MPa}\\;(\\times${(governingShearDir === 'Y' ? enhFactorY : enhFactorX).toFixed(2)}),\\; v=${(governingShearDir === 'Y' ? vAppliedYMPa : vAppliedXMPa).toFixed(3)}\\text{ MPa}`,
      verdict: criticalSectionShear,
      clauseRef: 'CoP Concrete 2013 Cl. 6.7.3.3, Fig. 6.19 & Table 6.3',
      printedPage: 'p.49, 98–99',
      pdfPage: 112,
      codeUrl: `${CONCRETE_COP_URL}#page=112`,
      noteZh: wideSpacingTriggered
        ? `L/φ = ${maxSpacingRatio.toFixed(2)} > 3.0：剪力增強僅限每支樁中心 3φ 寬帶，其餘寬度採未增強 vc（Table 6.3 無箍筋下限 0.67、fcu 上限 80 MPa）。`
        : `L/φ = ${maxSpacingRatio.toFixed(2)} <= 3.0：全截面 b_v = ${bvXMm.toFixed(0)} mm 享有短剪跨增強（Table 6.3 (400/d)^0.25 = ${vcResX.depthFactor.toFixed(3)} >= 0.67）。`,
      noteEn: wideSpacingTriggered
        ? `L/phi > 3.0: shear enhancement restricted to 3*phi strips per pile; remaining width uses unenhanced vc.`
        : `L/phi <= 3.0: full width bv benefits from short-shear-span enhancement (Table 6.3 Note 2–3).`,
    },
    {
      stepId: 'pc.shear.punching',
      category: 'PUNCHING',
      titleZh: '柱周 1.5d 沖切剪力檢核（L/φ > 3 條件觸發）',
      titleEn: '1.5d Punching Shear Check Around Column (L/φ > 3 Trigger)',
      symbol: 'v_1 / v_c',
      valueText: punchingRequired
        ? `${v1MPa.toFixed(3)} / ${vcPunchMPa.toFixed(3)} MPa (V_p=${vPunchKN.toFixed(1)} kN)`
        : `EXEMPT (L/φ = ${maxSpacingRatio.toFixed(2)} ≤ 3.0)`,
      formulaLatex: 'u_1 = 2(c_x + c_y) + 12 d,\\quad v_1 = \\frac{V_{punch}}{u_1 d} \\le v_c\\;\\text{(required if } L > 3\\phi\\text{)}',
      substitutionLatex: punchingRequired
        ? `u_1=${u1Mm.toFixed(0)}\\text{ mm},\\; V_p=${vPunchKN.toFixed(1)}\\text{ kN} \\Rightarrow v_1=${v1MPa.toFixed(3)}\\text{ MPa} ${v1MPa <= vcPunchMPa ? '\\le' : '>'} v_c=${vcPunchMPa.toFixed(3)}\\text{ MPa}`
        : `L/\\phi = ${maxSpacingRatio.toFixed(2)} \\le 3.0 \\Rightarrow \\text{No 1.5d punching check required (Cl. 6.7.3.3)}`,
      verdict: punchingShear,
      clauseRef: 'CoP Concrete 2013 Cl. 6.7.3.3 & Cl. 6.1.5.7',
      printedPage: 'p.71, 98',
      pdfPage: 112,
      codeUrl: `${CONCRETE_COP_URL}#page=112`,
      noteZh: punchingRequired
        ? '樁心距超過 3φ，依法須檢核距柱面 1.5d 矩形臨界周長之沖切剪應力（採未增強 vc）。'
        : '依 HKCP-2013 Cl. 6.7.3.3，當相鄰樁心距 L <= 3φ 時，無須另行檢核 1.5d 柱周沖切。',
      noteEn: punchingRequired
        ? 'Pile spacing exceeds 3*phi: 1.5d rectangular punching perimeter check is mandatory against unenhanced vc.'
        : 'Per Cl. 6.7.3.3, 1.5d punching check is exempted when pile spacing L <= 3*phi.',
    },
    {
      stepId: 'pc.detail.anchorage',
      category: 'DETAILING',
      titleZh: '樁心以外全受拉錨固長度與端面上彎細部',
      titleEn: 'Full Tension Anchorage Beyond Pile Centreline (Cl. 8.4.4)',
      symbol: 'L_{anc}',
      valueText: `${anchorageLengthMm} mm (Avail. straight ${availableStraightOverhangMm.toFixed(0)} mm)`,
      formulaLatex: 'L_{anc} = \\frac{0.87 f_y}{4\\,\\beta\\sqrt{\\min(f_{cu}, 60)}}\\phi_{bar}',
      substitutionLatex: `L_{anc} = \\frac{0.87\\times ${fy}}{4\\times ${betaBond.toFixed(2)}\\sqrt{${Math.min(inputs.fcu, 60)}}}\\times ${inputs.barDiaXMm} = ${anchorageLengthMm}\\text{ mm}\\;(\\text{Overhang }${availableStraightOverhangMm.toFixed(0)}\\text{ mm})`,
      verdict: anchorageDetailing,
      clauseRef: 'CoP Concrete 2013 Cl. 6.7.3.1, Cl. 8.4.4 & Table 8.4',
      printedPage: 'p.98, 120',
      pdfPage: 134,
      codeUrl: `${CONCRETE_COP_URL}#page=134`,
      noteZh: bendUpHookRequired
        ? `樁心至承台邊直線淨長 ${availableStraightOverhangMm.toFixed(0)} mm < L_anc = ${anchorageLengthMm} mm：底面主筋必須沿承台端面向上彎折提供足額錨固長度（建議同步配置側面水平防裂筋 T12@250）。`
        : `樁心外直線伸出長度足額滿足 L_anc = ${anchorageLengthMm} mm；仍建議端面上彎並配置側面構造筋 T12@250。`,
      noteEn: bendUpHookRequired
        ? `Straight overhang (${availableStraightOverhangMm.toFixed(0)} mm) < L_anc (${anchorageLengthMm} mm): bend tension bars up the end faces of the cap for full anchorage.`
        : `Straight overhang satisfies L_anc = ${anchorageLengthMm} mm; nominal end bend-up and side T12@250 links recommended.`,
    },
  ];

  return {
    valid: true,
    blocked: false,
    blockReasons: [],
    warnings,
    geometry: {
      pileCount: inputs.pileCount,
      capLxMm,
      capLyMm,
      planAreaM2,
      capSelfWeightKN,
      dOuterMm,
      dInnerMm,
      dDesignMm,
      spacingRatioX,
      spacingRatioY,
      maxSpacingRatio,
      wideSpacingTriggered,
      polygonMm,
    },
    loads: {
      nSlsColKN,
      nUlsColKN,
      nSlsTotalKN,
      nUlsTotalKN,
      piles,
      pSlsMaxKN,
      pSlsMinKN,
      pUlsMaxKN,
      pUlsMinKN,
      slsUtilMax,
      tensionPileDetected,
      equilibriumResidualKN,
    },
    truss: {
      methodLabel,
      fyMPa: fy,
      tensionPerChordXKN,
      tensionTotalXKN,
      tensionPerChordYKN,
      tensionTotalYKN,
      bendingMomentFaceXKNm,
      strutAngleDeg,
      asReqXMm2,
      asReqYMm2,
      asMinXMm2,
      asMinYMm2,
      asMaxXMm2,
      asProvXMm2,
      asProvYMm2,
      asEffXMm2,
      asEffYMm2,
      rhoGrossXPct,
      utilX,
      utilY,
      anchorageLengthMm,
      availableStraightOverhangMm,
      bendUpHookRequired,
    },
    shear: {
      u0Mm,
      vMaxAppliedMPa,
      vMaxAllowMPa,
      colFaceUtil,
      avXMm,
      avYMm,
      bvXMm,
      bvYMm,
      vDesignXKN,
      vDesignYKN,
      vAppliedXMPa,
      vAppliedYMPa,
      rhoShearXPct,
      depthFactor: vcResX.depthFactor,
      vcBaseXMPa,
      vcBaseYMPa,
      enhFactorX,
      enhFactorY,
      vcEnhXMPa,
      vcEnhYMPa,
      vcEffXMPa,
      vcEffYMPa,
      shearUtilX,
      shearUtilY,
      governingShearDir,
      punchingRequired,
      u1Mm,
      vPunchKN,
      v1MPa,
      vcPunchMPa,
      punchingUtil,
    },
    verdicts: {
      slsPileLoad,
      trussFlexureX,
      trussFlexureY,
      colFaceShear,
      criticalSectionShear,
      punchingShear,
      anchorageDetailing,
      pileGeotechCapacity,
      groupSettlementLateral,
      overall,
    },
    steps,
  };
}

/**
 * Default PC1 preset: exact IVE CON4339 CH7 §7.2.4 4-pile square cap benchmark
 * (φ=450, L=1350, cap=2100×2100×700, c=425, C35, 11T20, Gk=1100, Qk=600 -> Fu=2500 kN).
 */
export const DEFAULT_PILE_CAP_INPUTS: PileCapInputs = {
  pileCount: 4,
  pileDiaMm: 450,
  pileSpacingXMm: 1350,
  pileSpacingYMm: 1350,
  edgeClearanceMm: 150,
  thicknessMm: 700,
  pileEmbedmentMm: 75,
  colCxMm: 425,
  colCyMm: 425,
  coverMm: 75,
  fcu: 35,
  steelGrade: '500B',
  barDiaXMm: 20,
  barCountX: 11,
  barDiaYMm: 20,
  barCountY: 11,
  concentrateBarsInPileBands: true,
  gkKN: 1100,
  qkKN: 600,
  mxSlsKNm: 0,
  mySlsKNm: 0,
  mxUlsKNm: 0,
  myUlsKNm: 0,
  includeCapSelfWeight: false,
  pileAllowableLoadKN: 600,
  pileProvenanceNote: 'IVE CON4339 CH7 §7.2.4 Worked Benchmark · CoP Foundations 2017 Ch. 5 (Ø450 Pile)',
};
