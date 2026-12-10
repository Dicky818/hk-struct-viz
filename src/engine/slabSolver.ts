import { assertSectionGeometry } from './geometryValidation';
import { isSlabShearRelianceHeld, SLAB_SHEAR_HOLD_ZH, SLAB_SHEAR_HOLD_EN } from './slabShearReliance';
import {
  barAreaMm2,
  calcTable63Vc,
  concreteElasticModulus,
  gradeToFy,
  gradeToPrefix,
  makeCopRef,
  stressBlockDepthFactor,
} from './hkcpMaterials';
import {
  calcHkAlphaMin,
  calcHkVr,
  calcTable74TensionFactor,
  calcTable75CompFactor,
  interpOnGrid,
  lookupTable65Alpha,
  lookupTable73BasicRatio,
  TABLE_6_10_FLAT_SLAB,
  TABLE_6_4,
  TABLE_6_6_AND_6_7,
} from './slabTables';
import type { TraceableStep } from '../types/structural';
import { calculateSlabTable63, classifyPunchingRing, classifyRibShear, classifySolidSlabShear } from './slabShear';
import { calcExactRectOpeningDeduction } from './punchingOpening';
import { evaluateTransferSlab } from './transferSlabDesign';
import type {
  FlatSlabStripSummary,
  PunchingCheckResult,
  PunchingPerimeterRing,
  SlabAnalysisResult,
  SlabCrackResult,
  SlabDeflectionResult,
  SlabInputs,
  SlabSectionStation,
  SlabLoadState,
  SlabLoadWorkings,
  SlabStripDesign,
  SolidSlabEdgeShearCheck,
  TwoWaySummary,
  WaffleCheckResult,
} from '../types/slab';

const GAMMA_CONCRETE_KN_M3 = 24.5; // HK CoP DIL 2011 reinforced concrete unit weight
const ES_MPA = 200_000;

/** Preserve the existing solver's geometry normalization and signed load inputs. */
export function calculateSlabLoadWorkings(inputs: SlabInputs): SlabLoadWorkings {
  assertSectionGeometry('slab', inputs);
  const isWaffle = inputs.slabType === 'waffle';
  const toppingMm = isWaffle ? Math.min(inputs.thicknessMm - 20, inputs.toppingMm) : inputs.thicknessMm;
  const ribDepthMm = isWaffle ? Math.max(0, inputs.thicknessMm - toppingMm) : 0;
  const ribSpacingMm = isWaffle ? Math.max(inputs.ribWidthMm + 50, inputs.ribSpacingMm) : 0;
  const ribWidthMm = isWaffle ? Math.min(ribSpacingMm - 20, inputs.ribWidthMm) : 0;
  const ribVolumeFraction = isWaffle
    ? inputs.waffleDirection === 'two-way'
      ? (2 * ribSpacingMm * ribWidthMm - ribWidthMm * ribWidthMm) / (ribSpacingMm * ribSpacingMm)
      : ribWidthMm / ribSpacingMm
    : 0;
  const equivalentThicknessM = (toppingMm + ribDepthMm * ribVolumeFraction) / 1000;
  const analyticalStripWidthM = 1.0;
  const state = (includeSelfWeight: boolean): SlabLoadState => {
    const selfWeightKPa = includeSelfWeight ? equivalentThicknessM * GAMMA_CONCRETE_KN_M3 : 0;
    const gkTotalKPa = selfWeightKPa + inputs.gkFinishesKPa;
    const qkKPa = inputs.qkImposedKPa;
    const nUlsKPa = 1.4 * gkTotalKPa + 1.6 * qkKPa;
    const stripLineLoadKNPerM = nUlsKPa * analyticalStripWidthM;
    return {
      selfWeightKPa, gkTotalKPa, qkKPa, nUlsKPa,
      nSlsKPa: gkTotalKPa + qkKPa,
      stripLineLoadKNPerM,
      simpleStripMomentKNm: inputs.slabType === 'one-way' && inputs.oneWaySupport === 'simply-supported'
        ? stripLineLoadKNPerM * Math.max(0.5, inputs.lxM) ** 2 / 8 : undefined,
    };
  };
  const selfWeightOn = state(true);
  const selfWeightOff = state(false);
  return {
    unitWeightKNPerM3: GAMMA_CONCRETE_KN_M3, gammaG: 1.4, gammaQ: 1.6,
    analyticalStripWidthM, equivalentThicknessM,
    geometry: { overallDepthMm: inputs.thicknessMm, toppingMm, ribDepthMm, ribSpacingMm, ribWidthMm, ribVolumeFraction },
    current: inputs.includeSelfWeight ? selfWeightOn : selfWeightOff,
    selfWeightOn, selfWeightOff,
  };
}

/**
 * HKCP-2020 Cl. 6.1.2.4(b)-(c) three concrete strength tiers for flexural K' and x/d limit.
 */
function slabFlexureLimits(fcu: number): { Kprime: number; xOverDMax: number; sOverX: number } {
  if (fcu <= 45) return { Kprime: 0.156, xOverDMax: 0.5, sOverX: 0.9 };
  if (fcu <= 70) return { Kprime: 0.12, xOverDMax: 0.4, sOverX: 0.8 };
  return { Kprime: 0.094, xOverDMax: 0.33, sOverX: 0.72 };
}

/**
 * Design flexural reinforcement for a strip (per 1 m width or per waffle rib).
 * Handles rectangular strip AND T-section flanged waffle rib (checking neutral axis vs hf).
 */
function designFlexuralStrip(params: {
  id: string;
  label: string;
  labelEn: string;
  momentKNmPerM: number; // Moment per 1 m width (kNm/m)
  fcu: number;
  fy: number;
  barPrefix: 'R' | 'T';
  barDia: number;
  barSpacingMm: number;
  dEffMm: number;
  hMm: number;
  rhoMinPct: number;
  /** Optional flanged T-beam geometry for waffle mid-span */
  flange?: {
    bEffMm: number;     // Rib spacing sr (mm)
    bwMm: number;       // Rib web width (mm)
    hfMm: number;       // Topping thickness (mm)
    barsPerRib: number; // Number of bars inside rib
  };
}): SlabStripDesign {
  const {
    id,
    label,
    labelEn,
    momentKNmPerM,
    fcu,
    fy,
    barPrefix,
    barDia,
    barSpacingMm,
    dEffMm,
    hMm,
    rhoMinPct,
    flange,
  } = params;

  const { Kprime, xOverDMax, sOverX } = slabFlexureLimits(fcu);
  const Mabs = Math.abs(momentKNmPerM);

  // Determine effective design width and moment on that width
  const bDesign = flange ? flange.bEffMm : 1000;
  const M_Nmm = Mabs * (bDesign / 1000) * 1e6;
  const K = M_Nmm / Math.max(1, bDesign * dEffMm * dEffMm * fcu);
  const Kcap = Math.min(K, Kprime);
  const zRaw = dEffMm * (0.5 + Math.sqrt(Math.max(0, 0.25 - Kcap / 0.9)));
  const zMm = Math.min(0.95 * dEffMm, Math.max(0.5 * dEffMm, zRaw));
  const xMm = Math.min(xOverDMax * dEffMm, (dEffMm - zMm) / (0.5 * sOverX));

  let AsReqOnWidth = M_Nmm / Math.max(1, 0.87 * fy * zMm);

  // If flanged waffle and stress block s = lambda*x penetrates below topping hf, evaluate exact T-beam flange + web
  if (flange && sOverX * xMm > flange.hfMm && M_Nmm > 0) {
    const fcd = (0.67 * fcu) / 1.5;
    const Mf = fcd * (flange.bEffMm - flange.bwMm) * flange.hfMm * (dEffMm - 0.5 * flange.hfMm);
    const Mweb = Math.max(0, M_Nmm - Mf);
    const Kw = Mweb / Math.max(1, flange.bwMm * dEffMm * dEffMm * fcu);
    const zw = Math.min(
      0.95 * dEffMm,
      dEffMm * (0.5 + Math.sqrt(Math.max(0, 0.25 - Math.min(Kw, Kprime) / 0.9)))
    );
    const AsFlange = Mf / Math.max(1, 0.87 * fy * (dEffMm - 0.5 * flange.hfMm));
    const AsWeb = Mweb / Math.max(1, 0.87 * fy * zw);
    AsReqOnWidth = AsFlange + AsWeb;
  }

  // Convert back to per-metre basis for unified reporting
  const AsReqPerM = AsReqOnWidth * (1000 / bDesign);
  const grossAreaPerM = flange
    ? ((flange.bEffMm * flange.hfMm + flange.bwMm * Math.max(0, hMm - flange.hfMm)) * 1000) /
      flange.bEffMm
    : 1000 * hMm;
  const AsMinPerM = (rhoMinPct / 100) * grossAreaPerM;
  const AsDesignReqPerM = Math.max(AsReqPerM, AsMinPerM);

  const area1 = barAreaMm2(barDia);
  const AsProvPerM = flange
    ? ((flange.barsPerRib * area1) * 1000) / flange.bEffMm
    : (area1 * 1000) / barSpacingMm;

  const barLabel = flange
    ? `${flange.barsPerRib}${barPrefix}${barDia}/rib`
    : `${barPrefix}${barDia}-${Math.round(barSpacingMm)}`;

  const utilRatio = AsProvPerM > 1e-4 ? AsDesignReqPerM / AsProvPerM : 9.99;
  const overK = K > Kprime;
  const status: SlabStripDesign['status'] =
    overK || utilRatio > 1.0 ? 'FAIL' : utilRatio > 0.9 ? 'WARN' : 'PASS';

  return {
    id,
    label,
    labelEn,
    momentKNmPerM,
    widthMm: bDesign,
    dEffMm,
    K,
    Kprime,
    zMm,
    xMm,
    AsReqMm2PerM: AsReqPerM,
    AsMinMm2PerM: AsMinPerM,
    AsProvMm2PerM: AsProvPerM,
    barLabel,
    utilRatio,
    status,
  };
}

/**
 * Full HKCP-2020 Cl. 6.1.5.6–6.1.5.7 Multi-Perimeter Punching Shear Solver
 * (supports Flat Slabs with/without Drop Panels & Column Heads, and Waffle Solid Heads).
 */
function solvePunchingShear(params: {
  inputs: SlabInputs;
  nUlsKPa: number;
  dTopColXMm: number;
  dTopColYMm: number;
  dAtColMm: number;
  hAtColMm: number;
  AsTopAvgPerM: number; // Average orthogonal top tension steel over column (mm2/m)
  topSteelYSameAsX: boolean;
  fyv: number;
  applicable: boolean;
}): PunchingCheckResult {
  const {
    inputs,
    nUlsKPa,
    dTopColXMm,
    dTopColYMm,
    dAtColMm,
    hAtColMm,
    AsTopAvgPerM,
    topSteelYSameAsX,
    fyv,
    applicable,
  } = params;

  const vMaxLimitMPa = Math.min(0.8 * Math.sqrt(inputs.fcu), 7.0); // Cl. 6.1.5.7(b)
  const vrMPa = calcHkVr(inputs.fcu);
  const anchorageConfirmed = inputs.slabShearAnchorageConfirmed === true;
  const multiOpeningUnsupported =
    inputs.hasOpening && inputs.openingCount !== undefined && inputs.openingCount !== 1;

  if (!applicable) {
    return {
      applicable: false,
      location: inputs.columnLocation,
      dEffMm: dAtColMm,
      hAtColMm,
      cxEffMm: inputs.colWidthXmm,
      cyEffMm: inputs.colWidthYmm,
      Vt_kN: 0,
      Mt_kNm: 0,
      betaMomentFactor: 1,
      Veff_kN: 0,
      vMaxFaceMPa: 0,
      vMaxLimitMPa,
      vcMPa: 0,
      vrMPa,
      openingWithin6d: false,
      openingIgnoredSmall: false,
      openingAngleDeg: 0,
      perimeters: [],
      linksRequired: false,
      thicknessUnder200Block: false,
      over2VcFailure: false,
      totalAsvReqMm2: 0,
      outermostSafeDistMm: 0,
      status: 'PASS',
    };
  }

  // Effective column footprint (incorporating flared column head Eq. 6.37 if enabled)
  const cxEffMm = inputs.hasColumnHead
    ? Math.max(inputs.colWidthXmm, inputs.columnHeadDiaMm)
    : inputs.colWidthXmm;
  const cyEffMm = inputs.hasColumnHead
    ? Math.max(inputs.colWidthYmm, inputs.columnHeadDiaMm)
    : inputs.colWidthYmm;

  // Tributary shear force Vt from surrounding panel(s)
  const panelAreaM2 = inputs.lxM * inputs.lyM;
  const locFactor =
    inputs.columnLocation === 'internal'
      ? 1.0
      : inputs.columnLocation === 'edge'
      ? 0.55
      : 0.3;
  const Vt_kN = nUlsKPa * panelAreaM2 * locFactor;

  // Effective shear force Veff including moment transfer (Cl. 6.1.5.6 Eq. 6.40 / 6.41)
  const xspMm = cxEffMm + 3 * dAtColMm; // Side of 1.5d perimeter parallel to bending axis
  let betaMomentFactor = 1.15;
  if (inputs.columnLocation === 'internal') {
    betaMomentFactor = inputs.useExactMomentTransfer
      ? 1.0 + (1.5 * Math.abs(inputs.mtTransferKNm) * 1000) / Math.max(1, Vt_kN * xspMm)
      : 1.15;
  } else if (inputs.columnLocation === 'edge') {
    betaMomentFactor = inputs.useExactMomentTransfer
      ? 1.25 + (1.5 * Math.abs(inputs.mtTransferKNm) * 1000) / Math.max(1, Vt_kN * xspMm)
      : 1.4;
  } else {
    betaMomentFactor = 1.25;
  }
  const Veff_kN = Vt_kN * betaMomentFactor;

  // Exact HKCP-2020 Table 6.3 (fcu <= 80, no-links depth floor 0.67) using orthogonal top tension steel avg
  const vcMPa = calculateSlabTable63({
    fcu: inputs.fcu,
    AsEffectiveMm2: AsTopAvgPerM,
    bMm: 1000,
    dMm: dAtColMm,
    qualifyingMinimumLinks: false,
  }).vcMPa;

  // Perimeter length helper respecting Cl. 6.1.5.7(h) Fig. 6.15 free edge / corner truncation
  const calcRectPerimeter = (kDist: number): { wx: number; wy: number; uGross: number } => {
    const a = kDist * dAtColMm;
    if (inputs.columnLocation === 'internal') {
      const wx = cxEffMm + 2 * a;
      const wy = cyEffMm + 2 * a;
      return { wx, wy, uGross: 2 * (wx + wy) };
    }
    if (inputs.columnLocation === 'edge') {
      // Edge parallel to Y (free edge on left of column): 3 sides
      const wx = cxEffMm + a;
      const wy = cyEffMm + 2 * a;
      return { wx, wy, uGross: 2 * wx + wy };
    }
    // Corner column: 2 sides
    const wx = cxEffMm + a;
    const wy = cyEffMm + a;
    return { wx, wy, uGross: wx + wy };
  };

  const perimeters: PunchingPerimeterRing[] = [];
  const linkArea1 = barAreaMm2(inputs.punchLinkDia);

  // Ring 0: Column Face u0 (Eq. 6.42)
  const p0 = calcRectPerimeter(0);
  const vMaxFaceMPa = (Veff_kN * 1000) / (p0.uGross * dAtColMm);
  perimeters.push({
    ringIndex: 0,
    distanceOverD: 0,
    distanceMm: 0,
    rectWidthXmm: p0.wx,
    rectWidthYmm: p0.wy,
    uGrossMm: p0.uGross,
    uOpeningDeductMm: 0,
    uEffMm: p0.uGross,
    vMPa: vMaxFaceMPa,
    vcMPa: vMaxLimitMPa,
    vOverVc: vMaxFaceMPa / Math.max(0.01, vMaxLimitMPa),
    regime: 'CRUSHING_FACE',
    sumAsvReqMm2: 0,
    numLegsSuggested: 0,
    status: vMaxFaceMPa <= vMaxLimitMPa ? 'PASS' : 'FAIL',
  });

  // Successive outer perimeters: u1 at 1.5d, then +0.75d increments until v <= vc (up to 7 rings)
  let openingWithin6d = false;
  let openingIgnoredSmall = false;
  let openingAngleDeg = 0;
  let totalAsvReqMm2 = 0;
  let outermostSafeDistMm = 1.5 * dAtColMm;
  let linksRequired = false;
  let over2VcFailure = false;
  let boundaryReview = false;
  let wafflePunchingCutsIntoRibs = false;
  let outerPerimetersExhausted = false;

  for (let idx = 1; idx <= 7; idx++) {
    const kDist = 1.5 + (idx - 1) * 0.75;
    const distMm = kDist * dAtColMm;
    const geom = calcRectPerimeter(kDist);
    const openDed = calcExactRectOpeningDeduction({
      location: inputs.columnLocation,
      cxMm: cxEffMm,
      cyMm: cyEffMm,
      distFromFaceMm: distMm,
      dEffMm: dAtColMm,
      hAtColMm,
      hasOpening: inputs.hasOpening,
      offsetXmm: inputs.openingOffsetXmm,
      offsetYmm: inputs.openingOffsetYmm,
      widthXmm: inputs.openingWidthXmm,
      widthYmm: inputs.openingWidthYmm,
    });
    if (idx === 1) {
      openingWithin6d = openDed.within6d;
      openingIgnoredSmall = openDed.ignoredSmall;
      openingAngleDeg = openDed.angleDeg;
    }

    if (
      inputs.slabType === 'waffle' &&
      inputs.waffleDirection === 'two-way' &&
      (geom.wx > inputs.solidHeadSizeMm || geom.wy > inputs.solidHeadSizeMm)
    ) {
      wafflePunchingCutsIntoRibs = true;
    }

    const uEffMm = geom.uGross - openDed.deductMm;
    const vMPa = uEffMm > 0 ? (Veff_kN * 1000) / (uEffMm * dAtColMm) : Infinity;
    const vOverVc = vMPa / vcMPa;

    const ringClass = classifyPunchingRing({
      v: vMPa,
      vc: vcMPa,
      vr: vrMPa,
      uEffMm: Math.max(0, uEffMm),
      dEffMm: dAtColMm,
      fyv,
      hAtColMm,
      anchorageConfirmed,
    });
    if (ringClass.boundaryReview) boundaryReview = true;
    if (ringClass.linksRequired) linksRequired = true;
    if (ringClass.over2VcFailure) over2VcFailure = true;
    if (ringClass.regime === 'SAFE_NO_LINKS') {
      outermostSafeDistMm = distMm;
    }
    const regime = ringClass.regime;
    const sumAsvReqMm2 = ringClass.sumAsvReqMm2;
    const ringStatus = ringClass.status;

    // Minimum legs to satisfy both area & circumferential spacing <= 1.5d (Cl. 6.1.5.7(f))
    const minLegsSpacing = Math.ceil(Math.max(0, uEffMm) / Math.max(80, 1.5 * dAtColMm));
    const numLegsSuggested =
      sumAsvReqMm2 > 0 ? Math.max(minLegsSpacing, Math.ceil(sumAsvReqMm2 / linkArea1)) : 0;

    totalAsvReqMm2 += sumAsvReqMm2;

    perimeters.push({
      ringIndex: idx,
      distanceOverD: kDist,
      distanceMm: distMm,
      rectWidthXmm: geom.wx,
      rectWidthYmm: geom.wy,
      uGrossMm: geom.uGross,
      uOpeningDeductMm: openDed.deductMm,
      uEffMm,
      vMPa,
      vcMPa,
      vOverVc,
      regime,
      sumAsvReqMm2,
      numLegsSuggested,
      status: ringStatus,
      boundaryReview: ringClass.boundaryReview,
    });

    if (vMPa < vcMPa && idx >= 1) {
      break;
    }
    if (idx === 7 && vMPa >= vcMPa) {
      outerPerimetersExhausted = true;
    }
  }

  // Punching check at 1.5 * d_slab_top,avg outside Drop Panel edge (explicit outer top steel, no 0.75 fallback)
  let dropEdgeCheck: PunchingCheckResult['dropEdgeCheck'];
  if (inputs.slabType === 'flat-slab' && inputs.hasDropPanel && inputs.dropExtraDepthMm > 0) {
    const deDiaX = inputs.dropEdgeTopBarDia!;
    const deDiaY = inputs.dropEdgeTopBarDiaY ?? deDiaX;
    const deSpX = inputs.dropEdgeTopBarSpacingMm!;
    const deSpY = inputs.dropEdgeTopBarSpacingYmm ?? deSpX;
    const dSlabTopX = inputs.thicknessMm - inputs.coverMm - deDiaX / 2;
    const dSlabTopY = inputs.thicknessMm - inputs.coverMm - deDiaX - deDiaY / 2;
    const dSlabTopAvgMm = 0.5 * (dSlabTopX + dSlabTopY);
    const AsDropEdgeX = (barAreaMm2(deDiaX) * 1000) / deSpX;
    const AsDropEdgeY = (barAreaMm2(deDiaY) * 1000) / deSpY;
    const AsDropEdgeAvgPerM = 0.5 * (AsDropEdgeX + AsDropEdgeY);

    const aDrop = 1.5 * dSlabTopAvgMm;
    const uDropGrossMm =
      inputs.columnLocation === 'internal'
        ? 2 * (inputs.dropSizeXmm + 2 * aDrop + (inputs.dropSizeYmm + 2 * aDrop))
        : inputs.columnLocation === 'edge'
        ? 2 * (inputs.dropSizeXmm + aDrop) + (inputs.dropSizeYmm + 2 * aDrop)
        : inputs.dropSizeXmm + aDrop + (inputs.dropSizeYmm + aDrop);
    const openDrop = calcExactRectOpeningDeduction({
      location: inputs.columnLocation,
      cxMm: inputs.dropSizeXmm,
      cyMm: inputs.dropSizeYmm,
      distFromFaceMm: aDrop,
      dEffMm: dSlabTopAvgMm,
      hAtColMm: inputs.thicknessMm,
      hasOpening: inputs.hasOpening,
      offsetXmm: inputs.openingOffsetXmm,
      offsetYmm: inputs.openingOffsetYmm,
      widthXmm: inputs.openingWidthXmm,
      widthYmm: inputs.openingWidthYmm,
    });
    const uDropMm = uDropGrossMm - openDrop.deductMm;
    const vcSlabMPa = calculateSlabTable63({
      fcu: inputs.fcu,
      AsEffectiveMm2: AsDropEdgeAvgPerM,
      bMm: 1000,
      dMm: dSlabTopAvgMm,
      qualifyingMinimumLinks: false,
    }).vcMPa;
    const vDropMPa = uDropMm > 0 ? (Veff_kN * 1000) / (uDropMm * dSlabTopAvgMm) : Infinity;
    const dropStatus: 'PASS' | 'WARN' | 'FAIL' =
      uDropMm <= 0 || vDropMPa >= vcSlabMPa ? 'FAIL' : anchorageConfirmed ? 'PASS' : 'WARN';
    dropEdgeCheck = {
      uDropMm,
      uDropGrossMm,
      uDropOpeningDeductMm: openDrop.deductMm,
      dSlabMm: dSlabTopAvgMm,
      AsDropEdgeAvgPerM,
      vDropMPa,
      vcSlabMPa,
      status: dropStatus,
    };
  }

  const thicknessUnder200Block = linksRequired && hAtColMm <= 200;
  const status: PunchingCheckResult['status'] =
    multiOpeningUnsupported || wafflePunchingCutsIntoRibs
      ? 'NOT_ASSESSED'
      : vMaxFaceMPa > vMaxLimitMPa ||
        over2VcFailure ||
        thicknessUnder200Block ||
        dropEdgeCheck?.status === 'FAIL'
      ? 'FAIL'
      : linksRequired || !anchorageConfirmed || outerPerimetersExhausted || dropEdgeCheck?.status === 'WARN'
      ? 'WARN'
      : 'PASS';

  return {
    applicable: true,
    location: inputs.columnLocation,
    dEffMm: dAtColMm,
    hAtColMm,
    cxEffMm,
    cyEffMm,
    Vt_kN,
    Mt_kNm: inputs.mtTransferKNm,
    betaMomentFactor,
    Veff_kN,
    vMaxFaceMPa,
    vMaxLimitMPa,
    vcMPa,
    vrMPa,
    openingWithin6d,
    openingIgnoredSmall,
    openingAngleDeg,
    perimeters,
    linksRequired,
    thicknessUnder200Block,
    over2VcFailure,
    totalAsvReqMm2,
    outermostSafeDistMm,
    dTopColXMm,
    dTopColYMm,
    AsTopAvgPerM,
    topSteelYSameAsX,
    anchorageConfirmed,
    installedLinksVerified: false,
    boundaryReview,
    multiOpeningUnsupported,
    wafflePunchingCutsIntoRibs,
    outerPerimetersExhausted,
    dropEdgeCheck,
    status,
  };
}

/**
 * Direct surface crack width calculation per HKCP-2020 Cl. 7.2.3 Eq. 7.1 & Eq. 7.2 (p. 103-104).
 */
function calcDirectCrackWidth(params: {
  Msls_kNmPerM: number;
  bMm: number;
  btMm?: number; // Width at centroid of tension steel (Eq. 7.2: bw for waffle ribs, 1000 for solid slab)
  hMm: number;
  dMm: number;
  coverMm: number;
  barDia: number;
  barSpacingMm: number;
  AsProvMm2: number;
  fcu: number;
  crackLimitMm: 0.3 | 0.2 | 0.1;
}): { acrMm: number; xCrackedMm: number; eps1: number; epsM: number; wkMm: number } {
  const {
    Msls_kNmPerM,
    bMm,
    btMm = bMm,
    hMm,
    dMm,
    coverMm,
    barDia,
    barSpacingMm,
    AsProvMm2,
    fcu,
    crackLimitMm,
  } = params;

  // Cl. 7.2.3: use half the instantaneous elastic modulus Ec,eff = 0.5 * Ec,28
  const EcEffMPa = 0.5 * concreteElasticModulus(fcu) * 1000;
  const alphaE = ES_MPA / Math.max(1000, EcEffMPa);
  const rho = AsProvMm2 / Math.max(1, bMm * dMm);

  // Cracked elastic neutral axis depth x: (b x^2)/2 = alphaE * As * (d - x)
  const ar = alphaE * rho;
  const xCrackedMm = Math.min(0.85 * dMm, dMm * (Math.sqrt(ar * ar + 2 * ar) - ar));
  const IcrMm4 =
    (bMm * Math.pow(xCrackedMm, 3)) / 3 +
    alphaE * AsProvMm2 * Math.pow(Math.max(1, dMm - xCrackedMm), 2);

  const M_Nmm = Math.abs(Msls_kNmPerM) * (bMm / 1000) * 1e6;
  const fsSlsMPa = (alphaE * M_Nmm * Math.max(1, dMm - xCrackedMm)) / Math.max(1, IcrMm4);
  const epsSteel = fsSlsMPa / ES_MPA;
  // Strain at tension surface (a' = h)
  const eps1 = epsSteel * ((hMm - xCrackedMm) / Math.max(1, dMm - xCrackedMm));

  // Eq. 7.2 / 7.2(a): stiffening factor (1.0 for 0.3mm, 1.5 for 0.1mm)
  const stiffNum = crackLimitMm <= 0.15 ? 1.5 : 1.0;
  const tensionStiffening =
    (stiffNum * btMm * Math.pow(Math.max(0, hMm - xCrackedMm), 2)) /
    Math.max(1, 3 * ES_MPA * AsProvMm2 * Math.max(1, dMm - xCrackedMm));
  const epsM = Math.max(0, eps1 - tensionStiffening);

  // Distance from mid-point between two bars at soffit to nearest bar surface
  const acrMm = Math.max(
    coverMm,
    Math.hypot(0.5 * barSpacingMm, coverMm + 0.5 * barDia) - 0.5 * barDia
  );
  const denom = 1 + (2 * (acrMm - coverMm)) / Math.max(1, hMm - xCrackedMm);
  const wkMm = (3 * acrMm * epsM) / Math.max(1, denom);

  return { acrMm, xCrackedMm, eps1, epsM, wkMm };
}

/**
 * Generate smooth 1D BMD / SFD / Deflection station profile along a slab strip span.
 */
function buildStripStations(
  spanM: number,
  wUlsKPa: number,
  mLeftNeg: number,
  mMidPos: number,
  mRightNeg: number,
  isCantilever: boolean,
  estMidDeltaMm: number,
  numPts = 41
): SlabSectionStation[] {
  const pts: SlabSectionStation[] = [];
  for (let i = 0; i < numPts; i++) {
    const u = i / (numPts - 1);
    const x = u * spanM;
    let M: number;
    let V: number;
    let deltaMm: number;

    if (isCantilever) {
      // Root at x = 0, free tip at x = spanM
      const rem = spanM - x;
      M = -0.5 * wUlsKPa * rem * rem;
      V = wUlsKPa * rem;
      deltaMm = estMidDeltaMm * ((6 * u * u - 4 * u * u * u + u * u * u * u) / 3);
    } else {
      // Smooth quadratic interpolation matching end hogging moments & mid-span sagging moment
      const mLine = (1 - u) * (-Math.abs(mLeftNeg)) + u * (-Math.abs(mRightNeg));
      const mMidLine = 0.5 * (-Math.abs(mLeftNeg) - Math.abs(mRightNeg));
      const sagArch = mMidPos - mMidLine;
      M = mLine + 4 * u * (1 - u) * sagArch;
      V = (Math.abs(mLeftNeg) - Math.abs(mRightNeg)) / Math.max(0.1, spanM) + (1 - 2 * u) * 0.5 * wUlsKPa * spanM;
      deltaMm = estMidDeltaMm * Math.sin(Math.PI * u);
    }

    pts.push({ posM: x, M_kNmPerM: M, V_kNPerM: V, deltaMm });
  }
  return pts;
}

// ============================================================
// MAIN HKCP-2020 SLAB SOLVER ENTRY POINT
// ============================================================

export function analyzeSlab(inputs: SlabInputs): SlabAnalysisResult {
  assertSectionGeometry('slab', inputs);
  const fy = gradeToFy(inputs.mainSteelGrade);
  const fyv = gradeToFy(inputs.linkSteelGrade);
  const mainPrefix = gradeToPrefix(inputs.mainSteelGrade);
  const linkPrefix = gradeToPrefix(inputs.linkSteelGrade);

  // Normalize lx <= ly for two-way calculations while respecting user inputs
  const lx = Math.max(0.5, inputs.lxM);
  const ly = Math.max(0.5, inputs.lyM);
  const shortSpan = inputs.slabType === 'two-way' ? Math.min(lx, ly) : lx;
  const longSpan = inputs.slabType === 'two-way' ? Math.max(lx, ly) : ly;
  const ratioLyOverLx = Math.max(1.0, longSpan / Math.max(0.5, shortSpan));

  // Self-weight (solid slab vs waffle equivalent thickness)
  const loadWorkings = calculateSlabLoadWorkings(inputs);
  const equivThicknessM = loadWorkings.equivalentThicknessM;
  const { selfWeightKPa, gkTotalKPa, qkKPa, nUlsKPa, nSlsKPa } = loadWorkings.current;

  // Effective depths (outer layer = X short span, inner layer = Y long span)
  const topBarDiaY = inputs.topBarDiaY ?? inputs.topBarDia;
  const topBarSpacingYmm = inputs.topBarSpacingYmm ?? inputs.topBarSpacingMm;
  const topSteelYSameAsX = inputs.topBarDiaY === undefined && inputs.topBarSpacingYmm === undefined;
  const dxMm = inputs.thicknessMm - inputs.coverMm - inputs.barDiaX / 2;
  const dyMm = inputs.thicknessMm - inputs.coverMm - inputs.barDiaX - inputs.barDiaY / 2;
  const dTopMm = inputs.thicknessMm - inputs.coverMm - inputs.topBarDia / 2;
  const dTopYMm = inputs.thicknessMm - inputs.coverMm - inputs.topBarDia - topBarDiaY / 2;
  const dSlabAvgMm = 0.5 * (dxMm + dyMm);

  // HKCP-2020 Cl. 9.3.1.1(a) minimum steel ratio with alpha_min
  const alphaMin = calcHkAlphaMin(inputs.fcu, fy);
  const rhoBasePct = fy === 250 ? 0.24 : 0.13;
  const rhoMinPct = rhoBasePct * alphaMin;

  // ------------------------------------------------------------
  // BRANCH 0: TRANSFER SLAB / TRANSFER PLATE (HK BD CoP Cl. 5.5, Cl. 6.1.5.7 & Apr 2024 Cl. 6.9)
  // ------------------------------------------------------------
  if (inputs.slabType === 'transfer-slab') {
    const tpEval = evaluateTransferSlab(inputs);
    const tp = tpEval.transferSlab;
    const tpStrips = tpEval.strips;
    const tpGovStrip = tpStrips.reduce((best, cur) => (cur.utilRatio > best.utilRatio ? cur : best), tpStrips[0]);
    const tpMaxMoment = Math.max(...tpStrips.map((s) => s.momentKNmPerM));
    const tpMaxShear = tp.V_lower_ULS_kN / Math.max(2 * (inputs.colWidthXmm + inputs.colWidthYmm) / 1000, 1);

    // SLS Deflection (Table 7.3-7.5 using multi-layer effective depth)
    const tpGovSpanM = Math.max(lx, ly);
    const tpDeflD = tp.dxMultiMm;
    const tpActualSpanOverD = (tpGovSpanM * 1000) / Math.max(1, tpDeflD);
    const tpBasicRatio = lookupTable73BasicRatio('continuous', 1.0);
    const tpLongSpanFactor = tpGovSpanM > 10.0 ? 10.0 / tpGovSpanM : 1.0;
    const tpSagStrip = tpStrips.find((s) => s.id === 'tp-sag-x') ?? tpGovStrip;
    const tpServiceStressFs = Math.min(
      (2 / 3) * fy,
      ((2 / 3) * fy * Math.max(tpSagStrip.AsReqMm2PerM, 1)) / Math.max(tpSagStrip.AsProvMm2PerM, 1)
    );
    const tpTensionMod = calcTable74TensionFactor(tpSagStrip.momentKNmPerM, 1000, tpDeflD, tpServiceStressFs);
    const tpCompMod = calcTable75CompFactor(0, 1000, tpDeflD);
    const tpAllowSpanOverD = tpBasicRatio * tpLongSpanFactor * tpTensionMod * tpCompMod;
    const tpDeflUtil = tpActualSpanOverD / Math.max(0.1, tpAllowSpanOverD);
    const tpLimitL250Mm = (tpGovSpanM * 1000) / 250;
    const tpEstDeflMm = tpLimitL250Mm * tpDeflUtil * 0.72;
    const tpDeflStatus: SlabDeflectionResult['status'] =
      tpDeflUtil > 1.0 ? 'FAIL' : tpDeflUtil > 0.9 ? 'WARN' : 'PASS';

    const tpDeflection: SlabDeflectionResult = {
      governingSpanM: tpGovSpanM,
      governingSpanLabel: 'Transfer Plate Span max(Lx, Ly)',
      dEffMm: tpDeflD,
      actualSpanOverD: tpActualSpanOverD,
      basicRatioTable73: tpBasicRatio,
      longSpanFactor: tpLongSpanFactor,
      flatSlabDropFactor: 1.0,
      tensionModTable74: tpTensionMod,
      compModTable75: tpCompMod,
      serviceStressFsMPa: tpServiceStressFs,
      allowableSpanOverD: tpAllowSpanOverD,
      utilRatio: tpDeflUtil,
      estDeflectionMm: tpEstDeflMm,
      limitL250Mm: tpLimitL250Mm,
      status: tpDeflStatus,
    };

    // SLS Crack Width (Cl. 7.2.3 Eq. 7.1 & Cl. 9.3.1.1(b) HK Max Spacing)
    const tpMaxAllowSpacingMain = Math.min(3 * inputs.thicknessMm, 400);
    const tpMaxAllowSpacingSec = Math.min(3.5 * inputs.thicknessMm, 450);
    const tpDtsSpacingOk =
      inputs.barSpacingXmm <= tpMaxAllowSpacingMain && inputs.barSpacingYmm <= tpMaxAllowSpacingSec;
    const tpCrackCalc = calcDirectCrackWidth({
      Msls_kNmPerM: tpSagStrip.momentKNmPerM * 0.68,
      bMm: 1000,
      hMm: inputs.thicknessMm,
      dMm: tpDeflD,
      coverMm: inputs.coverMm,
      barDia: inputs.barDiaX,
      barSpacingMm: inputs.barSpacingXmm,
      AsProvMm2: tpSagStrip.AsProvMm2PerM,
      fcu: inputs.fcu,
      crackLimitMm: inputs.crackLimitMm,
    });
    const tpSpacingCurve: { spacingMm: number; wkMm: number }[] = [];
    for (let sp = 100; sp <= 350; sp += 25) {
      const pt = calcDirectCrackWidth({
        Msls_kNmPerM: tpSagStrip.momentKNmPerM * 0.68,
        bMm: 1000,
        hMm: inputs.thicknessMm,
        dMm: tpDeflD,
        coverMm: inputs.coverMm,
        barDia: inputs.barDiaX,
        barSpacingMm: sp,
        AsProvMm2: tp.barLayers * ((barAreaMm2(inputs.barDiaX) * 1000) / sp),
        fcu: inputs.fcu,
        crackLimitMm: inputs.crackLimitMm,
      });
      tpSpacingCurve.push({ spacingMm: sp, wkMm: pt.wkMm });
    }
    const tpDirectCrackOk = tpCrackCalc.wkMm <= inputs.crackLimitMm;
    const tpCrackStatus: SlabCrackResult['status'] =
      !tpDirectCrackOk || !tpDtsSpacingOk
        ? 'FAIL'
        : tpCrackCalc.wkMm > 0.85 * inputs.crackLimitMm
        ? 'WARN'
        : 'PASS';
    const tpCracking: SlabCrackResult = {
      maxAllowSpacingMainMm: tpMaxAllowSpacingMain,
      maxAllowSpacingSecMm: tpMaxAllowSpacingSec,
      actualSpacingMainMm: inputs.barSpacingXmm,
      actualSpacingSecMm: inputs.barSpacingYmm,
      dtsSpacingOk: tpDtsSpacingOk,
      acrMm: tpCrackCalc.acrMm,
      xCrackedMm: tpCrackCalc.xCrackedMm,
      eps1: tpCrackCalc.eps1,
      epsM: tpCrackCalc.epsM,
      wkMm: tpCrackCalc.wkMm,
      wkLimitMm: inputs.crackLimitMm,
      directCrackOk: tpDirectCrackOk,
      spacingCurve: tpSpacingCurve,
      status: tpCrackStatus,
    };

    // Build X & Y BMD/SFD stations reflecting combined thick-plate + upper transferred column moment
    const mHogX = tpStrips[0]?.momentKNmPerM ?? 0;
    const mSagX = tpStrips[1]?.momentKNmPerM ?? 0;
    const mHogY = tpStrips[2]?.momentKNmPerM ?? 0;
    const mSagY = tpStrips[3]?.momentKNmPerM ?? 0;
    const tpStationsX = buildStripStations(lx, tp.wUlsKPa + tp.N_up_ULS_kN / (lx * ly), mHogX, mSagX, mHogX, false, tpEstDeflMm);
    const tpStationsY = buildStripStations(ly, tp.wUlsKPa + tp.N_up_ULS_kN / (lx * ly), mHogY, mSagY, mHogY, false, tpEstDeflMm);

    const tpSteps: TraceableStep[] = [
      ...tpEval.steps,
      {
        stepId: 'slab.flexure.governing',
        category: 'FLEXURE',
        title: `轉換板多層抗彎配筋檢核（${tpGovStrip.label}）`,
        titleEn: `Transfer Plate Multi-Layer Flexure (${tpGovStrip.labelEn})`,
        symbol: 'K, As,prov',
        value: `${tpGovStrip.AsReqMm2PerM.toFixed(0)} / ${tpGovStrip.AsProvMm2PerM.toFixed(0)}`,
        unit: 'mm²/m',
        sourcePages: [46, 68, 136],
        formulaLatex: String.raw`M_{0} = M_{0,\text{udl}} + \alpha M_{0,\text{col}},\quad K = \frac{M}{f_{cu} b d^2} \le K',\quad A_{s,\text{req}} = \max\!\left(\frac{M}{0.87 f_y z},\; 0.13\alpha_{\min}\% b h\right)`,
        substitutionLatex: String.raw`M = ${tpGovStrip.momentKNmPerM.toFixed(1)}\text{ kNm/m},\; d = ${tpGovStrip.dEffMm.toFixed(0)}\text{ mm},\; K = ${tpGovStrip.K.toFixed(4)} \le ${tpGovStrip.Kprime.toFixed(3)},\; A_{s,\text{min}} = ${tpGovStrip.AsMinMm2PerM.toFixed(0)}\text{ mm}^2/\text{m}`,
        status: tpGovStrip.status,
        note: `表 9.1 轉換板最小配筋率 ρ_min = ${rhoMinPct.toFixed(3)}%（α_min = ${alphaMin.toFixed(3)}）對應 ${tpGovStrip.AsMinMm2PerM.toFixed(0)} mm²/m；現配 ${tp.barLayers} 層主筋 ${tpGovStrip.barLabel}（${tpGovStrip.AsProvMm2PerM.toFixed(0)} mm²/m）。`,
        noteEn: `Table 9.1 minimum steel rho_min = ${rhoMinPct.toFixed(3)}% (${tpGovStrip.AsMinMm2PerM.toFixed(0)} mm2/m); provided ${tp.barLayers}-layer ${tpGovStrip.barLabel} (${tpGovStrip.AsProvMm2PerM.toFixed(0)} mm2/m).`,
        copSource: makeCopRef('Section 6 & 9 — Flexure & Min Steel', 'Cl. 6.1.2.4, Cl. 6.1.5.2 & Table 9.1', 68, 'Eq. 6.11–6.12', 'Table 6.10 & Table 9.1'),
      },
      {
        stepId: 'slab.sls.deflection',
        category: 'SLS',
        title: '轉換板 SLS 撓度跨高比檢核（Table 7.3–7.5）',
        titleEn: 'Transfer Plate SLS Span/Depth Check (Table 7.3–7.5)',
        symbol: 'l / d',
        value: `${tpActualSpanOverD.toFixed(1)} / ${tpAllowSpanOverD.toFixed(1)}`,
        unit: tpDeflStatus,
        formulaLatex: String.raw`\left(\frac{l}{d}\right)_{\text{act}} \le \left(\frac{l}{d}\right)_{\text{basic}} \cdot k_{\text{long}} \cdot M_{\text{tens}}`,
        substitutionLatex: String.raw`\frac{${(tpGovSpanM * 1000).toFixed(0)}}{${tpDeflD.toFixed(0)}} = ${tpActualSpanOverD.toFixed(2)} \le ${tpAllowSpanOverD.toFixed(1)}`,
        status: tpDeflStatus,
        note: `厚轉換板剛度高（l/d = ${tpActualSpanOverD.toFixed(2)}），估算參考撓度 ≈ ${tpEstDeflMm.toFixed(1)} mm（L/250 = ${tpLimitL250Mm.toFixed(1)} mm）；仍須依 Cl. 5.5(c)(f) 於整棟模型複核長期徐變與支承柱壓縮差。`,
        noteEn: `Thick transfer plate stiffness l/d = ${tpActualSpanOverD.toFixed(2)}, ref deflection ~ ${tpEstDeflMm.toFixed(1)} mm; verify long-term creep & differential shortening per Cl. 5.5.`,
        sourcePages: [107],
        copSource: makeCopRef('Section 7 — SLS Deflection', 'Cl. 7.3.4.2 – Cl. 7.3.4.5', 121, undefined, 'Table 7.3 – Table 7.5 (printed p.107 / PDF p.121)'),
      },
      {
        stepId: 'slab.sls.cracking',
        category: 'SLS',
        title: '轉換板裂縫寬度與大體積早期熱裂縫檢核（Cl. 7.2.3 & Cl. 7.2.4）',
        titleEn: 'Transfer Plate Crack Width (Eq. 7.1) & Early Thermal Cracking (Cl. 7.2.4)',
        symbol: 'w_k',
        value: `${tpCrackCalc.wkMm.toFixed(3)} / ${inputs.crackLimitMm.toFixed(2)}`,
        unit: 'mm',
        formulaLatex: String.raw`w_k = \frac{3 a_{cr} \varepsilon_m}{1 + 2\left(\frac{a_{cr} - c_{\min}}{h - x}\right)},\quad s_{\max,\text{main}} = \min(3h, 400\text{ mm})`,
        substitutionLatex: String.raw`a_{cr}=${tpCrackCalc.acrMm.toFixed(1)}\text{ mm},\; x=${tpCrackCalc.xCrackedMm.toFixed(1)}\text{ mm} \Rightarrow w_k = ${tpCrackCalc.wkMm.toFixed(3)}\text{ mm}`,
        status: tpCrackStatus,
        note: `香港 Cl. 9.3.1.1(b) 主筋最大間距 ${tpMaxAllowSpacingMain} mm（實配 ${inputs.barSpacingXmm} mm）；h ≥ 1000 mm 須依 Cl. 7.2.4 控溫防裂（ΔT ≤ 20°C）。`,
        noteEn: `HKCP Cl. 9.3.1.1(b) max spacing ${tpMaxAllowSpacingMain} mm; h >= 1000 mm requires Cl. 7.2.4 early thermal crack control (deltaT <= 20 C).`,
        sourcePages: [105],
        copSource: makeCopRef('Section 7 — Cracking & Early Thermal', 'Cl. 7.2.3, Cl. 7.2.4 & Cl. 9.3.1.1(b)', 119, 'Eq. 7.1 – 7.2', 'Cl. 7.2.4 (printed p.105 / PDF p.119)'),
      },
    ];

    const tpOverallStatus: SlabAnalysisResult['overallStatus'] =
      tp.status === 'FAIL' || tpDeflStatus === 'FAIL' || tpCrackStatus === 'FAIL'
        ? 'FAIL'
        : tp.status === 'BLOCKED'
        ? 'BLOCKED'
        : 'NOT_ASSESSED';

    const govPunch = tp.governingPunchingZone === 'upper' ? tp.upperPunching : tp.lowerPunching;
    const emptyWaffle: WaffleCheckResult = {
      applicable: false,
      direction: inputs.waffleDirection,
      clearRibGapMm: 0,
      ribDepthBelowFlangeMm: 0,
      maxRibDepthMm: 0,
      minToppingMm: 50,
      ribSpacingOk: true,
      ribDepthOk: true,
      toppingOk: true,
      neutralAxisInFlange: true,
      ribShearKN: 0,
      ribShearStressMPa: 0,
      ribVcMPa: 0,
      ribShearStatus: 'PASS',
      toppingMeshMinMm2PerM: 0,
      bwOverB: 1,
    };

    return {
      slabType: 'transfer-slab',
      loadWorkings,
      selfWeightKPa: tp.plateSelfWeightKPa,
      gkTotalKPa: tp.plateSelfWeightKPa + inputs.gkFinishesKPa,
      qkKPa,
      nUlsKPa: tp.wUlsKPa,
      nSlsKPa,
      dxMm: tp.dxMultiMm,
      dyMm: tp.dyMultiMm,
      alphaMin,
      rhoMinPct,
      strips: tpStrips,
      governingStrip: tpGovStrip,
      maxMomentKNmPerM: tpMaxMoment,
      maxShearKNPerM: tpMaxShear,
      slabShearStressMPa: govPunch.v1MPa,
      slabVcMPa: govPunch.vcMPa,
      slabVmaxMPa: govPunch.vMaxLimitMPa,
      slabShearStatus: govPunch.status === 'FAIL' ? 'FAIL' : govPunch.status === 'PASS' ? 'PASS' : 'WARN',
      transferSlab: tp,
      punching: tpEval.punching,
      waffle: emptyWaffle,
      deflection: tpDeflection,
      cracking: tpCracking,
      stationsX: tpStationsX,
      stationsY: tpStationsY,
      mainRebarLabelX: tpEval.mainRebarLabelX,
      mainRebarLabelY: tpEval.mainRebarLabelY,
      topRebarLabel: tpEval.topRebarLabel,
      overallStatus: tpOverallStatus,
      warnings: tpEval.warnings,
      warningsEn: tpEval.warningsEn,
      steps: tpSteps,
    };
  }

  const warnings: string[] = [];
  const warningsEn: string[] = [];
  if (inputs.slabType !== 'one-way') {
    warnings.push(SLAB_SHEAR_HOLD_ZH);
    warningsEn.push(SLAB_SHEAR_HOLD_EN);
  } else {
    warnings.push('本輪僅覆核固定單向實心板荷載→抗彎→線剪力鏈；最大彎矩／集中荷載區較嚴間距（Cl. 9.3.1.1(b)(iii)–(iv)）、端支承頂筋詳圖及既有 SLS／參考撓度模型未完成本輪獨立驗證。線剪力 PASS 不代表整板規範驗證完成。');
    warningsEn.push('This audit covers the fixed one-way solid-slab load→flexure→linear-shear chain only. Stricter maximum-moment/concentrated-load spacing (Cl. 9.3.1.1(b)(iii)–(iv)), end-support top detailing and existing SLS/reference-deflection models remain outside this independent audit. A linear-shear PASS is not whole-slab verification.');
  }
  const strips: SlabStripDesign[] = [];

  let maxMomentKNmPerM = 0;
  let maxShearKNPerM = 0;
  let twoWaySummary: TwoWaySummary | undefined;
  let flatSlabSummary: FlatSlabStripSummary | undefined;

  // Profile shape parameters for X and Y diagrams
  let mxLeftNeg = 0;
  let mxMidPos = 0;
  let mxRightNeg = 0;
  let myLeftNeg = 0;
  let myMidPos = 0;
  let myRightNeg = 0;

  // Deflection support classification
  let deflSupport: 'cantilever' | 'simply-supported' | 'end-span' | 'continuous' = 'continuous';
  let governingSpanM = shortSpan;
  let governingSpanLabel = 'Short Span lx';
  let governingDeflStrip: SlabStripDesign | null = null;
  let bwOverB = 1.0;

  // ------------------------------------------------------------
  // BRANCH 1: ONE-WAY SOLID SLAB (Cl. 6.1.3.2 & Table 6.4)
  // ------------------------------------------------------------
  if (inputs.slabType === 'one-way') {
    governingSpanM = lx;
    governingSpanLabel = inputs.oneWaySupport === 'cantilever' ? 'Cantilever Span L' : 'One-Way Span Lx';

    if (inputs.oneWaySupport === 'cantilever') {
      deflSupport = 'cantilever';
      const mRoot = 0.5 * nUlsKPa * lx * lx;
      const vRoot = nUlsKPa * lx;
      mxLeftNeg = mRoot;
      mxMidPos = 0;
      mxRightNeg = 0;
      maxMomentKNmPerM = mRoot;
      maxShearKNPerM = vRoot;

      const sTop = designFlexuralStrip({
        id: 'ow_cant_top',
        label: '懸臂支座頂部主筋 (X)',
        labelEn: 'Cantilever Support Top Steel (X)',
        momentKNmPerM: mRoot,
        fcu: inputs.fcu,
        fy,
        barPrefix: mainPrefix,
        barDia: inputs.topBarDia,
        barSpacingMm: inputs.topBarSpacingMm,
        dEffMm: dTopMm,
        hMm: inputs.thicknessMm,
        rhoMinPct,
      });
      const sDist = designFlexuralStrip({
        id: 'ow_dist_y',
        label: '次方向分佈鋼筋 (Y · ≥20%主筋)',
        labelEn: 'Secondary Distribution Steel (Y · >=20%)',
        momentKNmPerM: 0,
        fcu: inputs.fcu,
        fy,
        barPrefix: mainPrefix,
        barDia: inputs.barDiaY,
        barSpacingMm: inputs.barSpacingYmm,
        dEffMm: dyMm,
        hMm: inputs.thicknessMm,
        rhoMinPct: Math.max(rhoMinPct, (0.2 * sTop.AsReqMm2PerM * 100) / (1000 * inputs.thicknessMm)),
      });
      strips.push(sTop, sDist);
      governingDeflStrip = sTop;

      // HKCP-2020 Cl. 9.4.1 Cantilever Slab Mandatory Thickness Guardrails
      if (lx > 1.2) {
        warnings.push(
          `懸臂板跨度 L = ${lx.toFixed(2)} m > 1.20 m：依 HKCP-2020 Cl. 9.4.1（p. 140），挑出超過 1200 mm 應改採梁板系統（Beam-and-Slab）或作專項防傾覆與裂縫控制。`
        );
        warningsEn.push(
          `Cantilever span L = ${lx.toFixed(2)} m > 1.20 m: per HKCP-2020 Cl. 9.4.1 (p. 140), beam-and-slab arrangement should be used instead of pure cantilevered slab.`
        );
      }
      const minCantH = lx <= 0.5 ? 110 : lx <= 0.75 ? 125 : 150;
      if (inputs.thicknessMm < minCantH) {
        warnings.push(
          `懸臂板厚 h = ${inputs.thicknessMm} mm 小於 Cl. 9.4.1 規定最小厚度 ${minCantH} mm。`
        );
        warningsEn.push(
          `Cantilever slab thickness h = ${inputs.thicknessMm} mm is below Cl. 9.4.1 minimum ${minCantH} mm.`
        );
      }
    } else if (inputs.oneWaySupport === 'simply-supported') {
      deflSupport = 'simply-supported';
      const mMid = (nUlsKPa * lx * lx) / 8;
      const vEnd = 0.5 * nUlsKPa * lx;
      mxMidPos = mMid;
      maxMomentKNmPerM = mMid;
      maxShearKNPerM = vEnd;

      const sMid = designFlexuralStrip({
        id: 'ow_ss_mid',
        label: '簡支跨中底部主筋 (X)',
        labelEn: 'Simply-Supported Mid-Span Bottom (X)',
        momentKNmPerM: mMid,
        fcu: inputs.fcu,
        fy,
        barPrefix: mainPrefix,
        barDia: inputs.barDiaX,
        barSpacingMm: inputs.barSpacingXmm,
        dEffMm: dxMm,
        hMm: inputs.thicknessMm,
        rhoMinPct,
      });
      const sDist = designFlexuralStrip({
        id: 'ow_dist_y',
        label: '橫向分佈鋼筋 (Y · Cl. 9.3.1.1)',
        labelEn: 'Transverse Distribution Steel (Y)',
        momentKNmPerM: 0,
        fcu: inputs.fcu,
        fy,
        barPrefix: mainPrefix,
        barDia: inputs.barDiaY,
        barSpacingMm: inputs.barSpacingYmm,
        dEffMm: dyMm,
        hMm: inputs.thicknessMm,
        rhoMinPct: Math.max(rhoMinPct, (0.2 * sMid.AsReqMm2PerM * 100) / (1000 * inputs.thicknessMm)),
      });
      strips.push(sMid, sDist);
      governingDeflStrip = sMid;
    } else {
      // Continuous one-way slab (2-5 spans, Table 6.4)
      deflSupport = inputs.oneWaySpanCount === 2 ? 'end-span' : 'continuous';
      const F = nUlsKPa * lx;
      const mEndSpan = TABLE_6_4.endSpanMidMomentCoeff * F * lx; // 0.086 Fl
      const mFirstIntSup = Math.abs(TABLE_6_4.firstIntSupportMomentCoeff) * F * lx; // 0.086 Fl
      const mIntSpan = TABLE_6_4.intSpanMidMomentCoeff * F * lx; // 0.063 Fl
      const vFirstInt = TABLE_6_4.firstIntSupportShearCoeff * F; // 0.60 F

      mxLeftNeg = 0;
      mxMidPos = mEndSpan;
      mxRightNeg = mFirstIntSup;
      maxMomentKNmPerM = Math.max(mEndSpan, mFirstIntSup);
      maxShearKNPerM = vFirstInt;

      const sEndMid = designFlexuralStrip({
        id: 'ow_cont_end',
        label: '邊跨跨中底部主筋 (0.086 Fl)',
        labelEn: 'End Span Mid Bottom (0.086 Fl)',
        momentKNmPerM: mEndSpan,
        fcu: inputs.fcu,
        fy,
        barPrefix: mainPrefix,
        barDia: inputs.barDiaX,
        barSpacingMm: inputs.barSpacingXmm,
        dEffMm: dxMm,
        hMm: inputs.thicknessMm,
        rhoMinPct,
      });
      const sSup = designFlexuralStrip({
        id: 'ow_cont_sup',
        label: '首內支座頂部負筋 (-0.086 Fl)',
        labelEn: '1st Interior Support Top (-0.086 Fl)',
        momentKNmPerM: mFirstIntSup,
        fcu: inputs.fcu,
        fy,
        barPrefix: mainPrefix,
        barDia: inputs.topBarDia,
        barSpacingMm: inputs.topBarSpacingMm,
        dEffMm: dTopMm,
        hMm: inputs.thicknessMm,
        rhoMinPct,
      });
      const sInt = designFlexuralStrip({
        id: 'ow_cont_int',
        label: '內跨跨中底部主筋 (0.063 Fl)',
        labelEn: 'Interior Span Bottom (0.063 Fl)',
        momentKNmPerM: mIntSpan,
        fcu: inputs.fcu,
        fy,
        barPrefix: mainPrefix,
        barDia: inputs.barDiaX,
        barSpacingMm: inputs.barSpacingXmm,
        dEffMm: dxMm,
        hMm: inputs.thicknessMm,
        rhoMinPct,
      });
      strips.push(sEndMid, sSup, sInt);
      governingDeflStrip = sEndMid;

      if (qkKPa > 5.0 || qkKPa > 1.25 * gkTotalKPa) {
        warnings.push(
          `外加荷載 Qk = ${qkKPa.toFixed(1)} kPa 超出 Table 6.4 簡化條件（Cl. 6.1.3.2(c)：Qk ≤ 5 kPa 且 Qk ≤ 1.25 Gk），工程提交建議改以彈性連續模型核對。`
        );
        warningsEn.push(
          `Imposed load Qk = ${qkKPa.toFixed(1)} kPa exceeds Table 6.4 simplified applicability (Cl. 6.1.3.2(c): Qk <= 5 kPa & <= 1.25 Gk).`
        );
      }
    }
  }

  // ------------------------------------------------------------
  // BRANCH 2: TWO-WAY SOLID SLAB (Cl. 6.1.3.3 Tables 6.5, 6.6 & 6.7)
  // ------------------------------------------------------------
  if (inputs.slabType === 'two-way') {
    governingSpanM = shortSpan;
    governingSpanLabel = `Short Span lx (${shortSpan.toFixed(2)} m)`;

    if (longSpan / shortSpan > 2.001) {
      warnings.push(
        `長短跨比 ly/lx = ${(longSpan / shortSpan).toFixed(2)} > 2.0：依 Cl. 6.1.3.3 應視作單向板設計（目前雙向係數表已自動截斷於 2.0）。`
      );
      warningsEn.push(
        `Aspect ratio ly/lx = ${(longSpan / shortSpan).toFixed(2)} > 2.0: slab behaves primarily one-way (coefficients capped at ly/lx = 2.0).`
      );
    }

    let betaSxNeg = 0;
    let betaSxPos = 0;
    let betaSyNeg = 0;
    let betaSyPos = 0;
    let betaVxCont = 0;
    let betaVxDisc = 0;
    let betaVyCont = 0;
    let betaVyDisc = 0;

    if (inputs.twoWayCase === 'table65_simply_supported') {
      deflSupport = 'simply-supported';
      const { alphaSx, alphaSy } = lookupTable65Alpha(ratioLyOverLx);
      betaSxPos = alphaSx;
      betaSyPos = alphaSy;
      betaVxDisc = interpOnGrid(ratioLyOverLx, TABLE_6_6_AND_6_7.case9_four_disc_restrained.betaVxDisc!);
      betaVyDisc = TABLE_6_6_AND_6_7.case9_four_disc_restrained.betaVyDisc;
    } else {
      const entry = TABLE_6_6_AND_6_7[inputs.twoWayCase];
      betaSxNeg = entry.betaSxNeg ? interpOnGrid(ratioLyOverLx, entry.betaSxNeg) : 0;
      betaSxPos = interpOnGrid(ratioLyOverLx, entry.betaSxPos);
      betaSyNeg = entry.betaSyNeg;
      betaSyPos = entry.betaSyPos;
      betaVxCont = entry.betaVxCont ? interpOnGrid(ratioLyOverLx, entry.betaVxCont) : 0;
      betaVxDisc = entry.betaVxDisc ? interpOnGrid(ratioLyOverLx, entry.betaVxDisc) : 0;
      betaVyCont = entry.betaVyCont;
      betaVyDisc = entry.betaVyDisc;

      // Table 7.3 Note 2: 26 if continuous both long edges, 23 if one long edge continuous, 20 if none
      const contLongCount = (entry.contTop ? 1 : 0) + (entry.contBottom ? 1 : 0);
      deflSupport =
        contLongCount === 2 ? 'continuous' : contLongCount === 1 ? 'end-span' : 'simply-supported';
    }

    const nlx2 = nUlsKPa * shortSpan * shortSpan;
    const msxNeg = betaSxNeg * nlx2;
    const msxPos = betaSxPos * nlx2;
    const msyNeg = betaSyNeg * nlx2;
    const msyPos = betaSyPos * nlx2;

    const vsx = Math.max(betaVxCont, betaVxDisc) * nUlsKPa * shortSpan;
    const vsy = Math.max(betaVyCont, betaVyDisc) * nUlsKPa * shortSpan;

    mxLeftNeg = msxNeg;
    mxMidPos = msxPos;
    mxRightNeg = msxNeg;
    myLeftNeg = msyNeg;
    myMidPos = msyPos;
    myRightNeg = msyNeg;

    maxMomentKNmPerM = Math.max(msxNeg, msxPos, msyNeg, msyPos);
    maxShearKNPerM = Math.max(vsx, vsy);

    const sXPos = designFlexuralStrip({
      id: 'tw_x_pos',
      label: '短向跨中底筋 Msx+ (外層 dx)',
      labelEn: 'Short-Span Mid Bottom Msx+ (dx)',
      momentKNmPerM: msxPos,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.barDiaX,
      barSpacingMm: inputs.barSpacingXmm,
      dEffMm: dxMm,
      hMm: inputs.thicknessMm,
      rhoMinPct,
    });
    const sYPos = designFlexuralStrip({
      id: 'tw_y_pos',
      label: '長向跨中底筋 Msy+ (內層 dy)',
      labelEn: 'Long-Span Mid Bottom Msy+ (dy)',
      momentKNmPerM: msyPos,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.barDiaY,
      barSpacingMm: inputs.barSpacingYmm,
      dEffMm: dyMm,
      hMm: inputs.thicknessMm,
      rhoMinPct,
    });
    strips.push(sXPos, sYPos);

    if (msxNeg > 0.01) {
      strips.push(
        designFlexuralStrip({
          id: 'tw_x_neg',
          label: '短向連續邊頂筋 Msx−',
          labelEn: 'Short-Span Continuous Edge Top Msx-',
          momentKNmPerM: msxNeg,
          fcu: inputs.fcu,
          fy,
          barPrefix: mainPrefix,
          barDia: inputs.topBarDia,
          barSpacingMm: inputs.topBarSpacingMm,
          dEffMm: dTopMm,
          hMm: inputs.thicknessMm,
          rhoMinPct,
        })
      );
    }
    if (msyNeg > 0.01) {
      strips.push(
        designFlexuralStrip({
          id: 'tw_y_neg',
          label: '長向連續邊頂筋 Msy−',
          labelEn: 'Long-Span Continuous Edge Top Msy-',
          momentKNmPerM: msyNeg,
          fcu: inputs.fcu,
          fy,
          barPrefix: mainPrefix,
          barDia: topBarDiaY,
          barSpacingMm: topBarSpacingYmm,
          dEffMm: dTopYMm,
          hMm: inputs.thicknessMm,
          rhoMinPct,
        })
      );
    }

    governingDeflStrip = sXPos;

    // Corner torsion reinforcement per Cl. 6.1.3.3(d) (0.75 * Asx_mid at corner of 2 disc edges)
    const numDisc =
      inputs.twoWayCase === 'table65_simply_supported'
        ? 0
        : TABLE_6_6_AND_6_7[inputs.twoWayCase].numDiscEdges;
    const cornerTorsionAs = numDisc >= 2 ? 0.75 * sXPos.AsReqMm2PerM : numDisc === 1 ? 0.375 * sXPos.AsReqMm2PerM : 0;

    twoWaySummary = {
      ratioLyOverLx,
      betaSxNeg,
      betaSxPos,
      betaSyNeg,
      betaSyPos,
      betaVxCont,
      betaVxDisc,
      betaVyCont,
      betaVyDisc,
      cornerTorsionAsMm2PerM: cornerTorsionAs,
      beamLoadShortEdgeKNPerM: vsy,
      beamLoadLongEdgeKNPerM: vsx,
    };
  }

  // ------------------------------------------------------------
  // BRANCH 3: FLAT SLAB (Cl. 6.1.5, Table 6.4, Table 6.10 & Punching)
  // ------------------------------------------------------------
  if (inputs.slabType === 'flat-slab') {
    governingSpanM = Math.max(lx, ly);
    governingSpanLabel = `Flat Slab Longer Span (${governingSpanM.toFixed(2)} m)`;
    deflSupport = inputs.columnLocation === 'internal' ? 'continuous' : 'end-span';

    if (Math.max(lx, ly) / Math.min(lx, ly) > 2.001) {
      warnings.push(
        `無梁樓蓋板格長寬比 ${(Math.max(lx, ly) / Math.min(lx, ly)).toFixed(2)} > 2.0（Cl. 6.1.5.1(a) 適用條件為長寬比 ≤ 2.0）。`
      );
      warningsEn.push(
        `Flat slab panel aspect ratio ${(Math.max(lx, ly) / Math.min(lx, ly)).toFixed(2)} > 2.0 (Cl. 6.1.5.1(a) limit).`
      );
    }

    // Simplified Table 6.4 total panel moments along primary X and Y spans (per panel width, then apportioned per Table 6.10)
    const colHeadEffM = inputs.hasColumnHead
      ? Math.min(0.25 * Math.min(lx, ly), inputs.columnHeadDiaMm / 1000)
      : Math.min(inputs.colWidthXmm, inputs.colWidthYmm) / 1000;
    const lxEff = Math.max(0.5, lx - (2 / 3) * colHeadEffM);
    const lyEff = Math.max(0.5, ly - (2 / 3) * colHeadEffM);

    const FpanelX = nUlsKPa * lx * ly; // Total panel ultimate load
    const mNegCoeff =
      inputs.columnLocation === 'internal'
        ? Math.abs(TABLE_6_4.intSupportMomentCoeff) // 0.063
        : Math.abs(TABLE_6_4.firstIntSupportMomentCoeff); // 0.086
    const mPosCoeff =
      inputs.columnLocation === 'internal'
        ? TABLE_6_4.intSpanMidMomentCoeff // 0.063
        : TABLE_6_4.endSpanMidMomentCoeff; // 0.086

    const MtotNegX = mNegCoeff * FpanelX * lxEff; // kNm across full width ly
    const MtotPosX = mPosCoeff * FpanelX * lxEff;
    const MtotNegY = mNegCoeff * FpanelX * lyEff; // kNm across full width lx
    const MtotPosY = mPosCoeff * FpanelX * lyEff;

    // Cl. 6.1.5.1(d): drop influences moment distribution only if smaller drop dim >= l_min / 3
    const minDropM = Math.min(inputs.dropSizeXmm, inputs.dropSizeYmm) / 1000;
    const dropQualifiesMoment = inputs.hasDropPanel && minDropM >= Math.min(lx, ly) / 3 - 1e-4;

    // Fig. 6.9 Strip Widths (in m):
    const minSpanM = Math.min(lx, ly);
    const colStripWidthX_m = dropQualifiesMoment ? Math.min(ly * 0.7, inputs.dropSizeYmm / 1000) : 0.5 * minSpanM;
    const midStripWidthX_m = Math.max(0.2, ly - colStripWidthX_m);
    const colStripWidthY_m = dropQualifiesMoment ? Math.min(lx * 0.7, inputs.dropSizeXmm / 1000) : 0.5 * minSpanM;
    const midStripWidthY_m = Math.max(0.2, lx - colStripWidthY_m);

    // Table 6.10 moment apportionment (adjusted proportionally per Note 1 if drop width narrows column strip)
    const stdColW = 0.5 * ly;
    const widthScale = dropQualifiesMoment && colStripWidthX_m < stdColW ? midStripWidthX_m / (ly - stdColW) : 1.0;
    const negMidPct = Math.min(45, TABLE_6_10_FLAT_SLAB.negMiddleStripPct * widthScale);
    const negColPct = 100 - negMidPct;
    const posMidPct = Math.min(60, TABLE_6_10_FLAT_SLAB.posMiddleStripPct * widthScale);
    const posColPct = 100 - posMidPct;

    // Moment per metre width (kNm/m)
    const mColNegPerM = (MtotNegX * (negColPct / 100)) / colStripWidthX_m;
    const mMidNegPerM = (MtotNegX * (negMidPct / 100)) / midStripWidthX_m;
    const mColPosPerM = (MtotPosX * (posColPct / 100)) / colStripWidthX_m;
    const mMidPosPerM = (MtotPosX * (posMidPct / 100)) / midStripWidthX_m;

    const hAtCol = inputs.hasDropPanel ? inputs.thicknessMm + inputs.dropExtraDepthMm : inputs.thicknessMm;
    const dTopAtCol = Math.max(45, hAtCol - inputs.coverMm - inputs.topBarDia / 2);

    const sColNeg = designFlexuralStrip({
      id: 'fs_col_neg',
      label: `柱上板帶頂部負筋 (${negColPct.toFixed(0)}%)`,
      labelEn: `Column Strip Top Neg (${negColPct.toFixed(0)}%)`,
      momentKNmPerM: mColNegPerM,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.topBarDia,
      barSpacingMm: inputs.topBarSpacingMm,
      dEffMm: dTopAtCol,
      hMm: hAtCol,
      rhoMinPct,
    });
    const sColPos = designFlexuralStrip({
      id: 'fs_col_pos',
      label: `柱上板帶底部正筋 (${posColPct.toFixed(0)}%)`,
      labelEn: `Column Strip Bot Pos (${posColPct.toFixed(0)}%)`,
      momentKNmPerM: mColPosPerM,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.barDiaX,
      barSpacingMm: inputs.barSpacingXmm,
      dEffMm: dxMm,
      hMm: inputs.thicknessMm,
      rhoMinPct,
    });
    const sMidPos = designFlexuralStrip({
      id: 'fs_mid_pos',
      label: `跨中板帶底部正筋 (${posMidPct.toFixed(0)}%)`,
      labelEn: `Middle Strip Bot Pos (${posMidPct.toFixed(0)}%)`,
      momentKNmPerM: mMidPosPerM,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.barDiaY,
      barSpacingMm: inputs.barSpacingYmm,
      dEffMm: dyMm,
      hMm: inputs.thicknessMm,
      rhoMinPct,
    });
    const sMidNeg = designFlexuralStrip({
      id: 'fs_mid_neg',
      label: `跨中板帶頂部負筋 (${negMidPct.toFixed(0)}%)`,
      labelEn: `Middle Strip Top Neg (${negMidPct.toFixed(0)}%)`,
      momentKNmPerM: mMidNegPerM,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.topBarDia,
      barSpacingMm: Math.min(400, inputs.topBarSpacingMm * 1.5),
      dEffMm: dTopMm,
      hMm: inputs.thicknessMm,
      rhoMinPct,
    });

    strips.push(sColNeg, sColPos, sMidPos, sMidNeg);
    governingDeflStrip = sColPos;

    mxLeftNeg = mColNegPerM;
    mxMidPos = mColPosPerM;
    mxRightNeg = mColNegPerM;
    myLeftNeg = (MtotNegY * (negColPct / 100)) / colStripWidthY_m;
    myMidPos = (MtotPosY * (posColPct / 100)) / colStripWidthY_m;
    myRightNeg = myLeftNeg;

    maxMomentKNmPerM = Math.max(mColNegPerM, mColPosPerM, mMidPosPerM);
    maxShearKNPerM = 0.55 * nUlsKPa * Math.max(lx, ly);

    // Cl. 6.1.5.4 Eq. 6.39: Edge / Corner column maximum transferable moment Mt,max = 0.15 * be * d^2 * fcu
    let edgeMtMaxKNm: number | undefined;
    let edgeBeMm: number | undefined;
    let edgeMtOk: boolean | undefined;
    if (inputs.columnLocation !== 'internal') {
      // Fig. 6.10 effective transfer breadth be = cx + y (or cx + cy for edge flush with face)
      edgeBeMm =
        inputs.columnLocation === 'edge'
          ? Math.min(ly * 500, inputs.colWidthYmm + inputs.colWidthXmm)
          : Math.min(ly * 500, inputs.colWidthYmm + 0.5 * inputs.colWidthXmm);
      edgeMtMaxKNm = (0.15 * edgeBeMm * dTopAtCol * dTopAtCol * inputs.fcu) / 1e6;
      edgeMtOk = Math.abs(inputs.mtTransferKNm) <= edgeMtMaxKNm;
      if (!edgeMtOk) {
        warnings.push(
          `邊／角柱傳遞彎矩 Mt = ${inputs.mtTransferKNm.toFixed(1)} kNm 超出 Eq. 6.39 上限 Mt,max = ${edgeMtMaxKNm.toFixed(1)} kNm（be = ${edgeBeMm.toFixed(0)} mm）。`
        );
        warningsEn.push(
          `Edge/corner column transfer moment Mt = ${inputs.mtTransferKNm.toFixed(1)} kNm exceeds Eq. 6.39 limit Mt,max = ${edgeMtMaxKNm.toFixed(1)} kNm (be = ${edgeBeMm.toFixed(0)} mm).`
        );
      }
    }

    flatSlabSummary = {
      colStripWidthXmm: colStripWidthX_m * 1000,
      midStripWidthXmm: midStripWidthX_m * 1000,
      colStripWidthYmm: colStripWidthY_m * 1000,
      midStripWidthYmm: midStripWidthY_m * 1000,
      negColPct,
      negMidPct,
      posColPct,
      posMidPct,
      dropQualifiesMoment,
      edgeMtMaxKNm,
      edgeBeMm,
      edgeMtOk,
    };
  }

  // ------------------------------------------------------------
  // BRANCH 4: WAFFLE / RIBBED SLAB (Cl. 6.1.4 & Table 6.9)
  // ------------------------------------------------------------
  let waffleResult: WaffleCheckResult = {
    applicable: false,
    direction: inputs.waffleDirection,
    clearRibGapMm: 0,
    ribDepthBelowFlangeMm: 0,
    maxRibDepthMm: 0,
    minToppingMm: 50,
    ribSpacingOk: true,
    ribDepthOk: true,
    toppingOk: true,
    neutralAxisInFlange: true,
    ribShearKN: 0,
    ribShearStressMPa: 0,
    ribVcMPa: 0,
    ribShearStatus: 'PASS',
    toppingMeshMinMm2PerM: 0,
    bwOverB: 1,
  };

  if (inputs.slabType === 'waffle') {
    const sr = inputs.ribSpacingMm;
    const bw = inputs.ribWidthMm;
    const hf = inputs.toppingMm;
    const clearRibGapMm = sr - bw;
    const ribDepthBelowFlangeMm = inputs.thicknessMm - hf;
    const maxRibDepthMm = 4 * bw; // Cl. 6.1.4.1(c)
    const minToppingMm = Math.max(50, clearRibGapMm / 10); // Table 6.9 (removable waffle formers)
    const ribSpacingOk = sr <= 1500;
    const ribDepthOk = ribDepthBelowFlangeMm <= maxRibDepthMm;
    const toppingOk = hf >= minToppingMm;
    bwOverB = bw / sr;

    if (!ribSpacingOk) {
      warnings.push(`井字／密肋中心距 sr = ${sr} mm 超出 Cl. 6.1.4.1(c) 限值 1500 mm。`);
      warningsEn.push(`Rib centre-to-centre spacing sr = ${sr} mm exceeds Cl. 6.1.4.1(c) limit 1500 mm.`);
    }
    if (!ribDepthOk) {
      warnings.push(
        `肋梁淨深 ${ribDepthBelowFlangeMm} mm 超出 4×bw = ${maxRibDepthMm} mm（Cl. 6.1.4.1(c)）。`
      );
      warningsEn.push(
        `Rib depth below flange ${ribDepthBelowFlangeMm} mm exceeds 4*bw = ${maxRibDepthMm} mm (Cl. 6.1.4.1(c)).`
      );
    }
    if (!toppingOk) {
      warnings.push(
        `面層厚 hf = ${hf} mm 小於 Table 6.9 最小要求 ${minToppingMm.toFixed(0)} mm（max(50, 淨距/10)）。`
      );
      warningsEn.push(
        `Topping thickness hf = ${hf} mm is less than Table 6.9 minimum ${minToppingMm.toFixed(0)} mm (max(50, clear/10)).`
      );
    }

    governingSpanM = inputs.waffleDirection === 'two-way' ? Math.max(lx, ly) : lx;
    governingSpanLabel =
      inputs.waffleDirection === 'two-way' ? 'Waffle Span (Flanged Table 7.3)' : 'Ribbed One-Way Span';
    deflSupport = inputs.columnLocation === 'internal' ? 'continuous' : 'end-span';

    // Moments: Two-way waffle analyzed as continuous flat/two-way grid (Cl. 6.1.4.2), one-way ribbed via Table 6.4
    let mPosPerM: number;
    let mNegSolidPerM: number;
    if (inputs.waffleDirection === 'two-way') {
      const entry = TABLE_6_6_AND_6_7.case1_interior;
      const bPos = interpOnGrid(ratioLyOverLx, entry.betaSxPos) * 1.25; // Flat-waffle column-grid amplification
      const bNeg = interpOnGrid(ratioLyOverLx, entry.betaSxNeg!) * 1.55; // Solid-head negative moment
      mPosPerM = bPos * nUlsKPa * shortSpan * shortSpan;
      mNegSolidPerM = bNeg * nUlsKPa * shortSpan * shortSpan;
    } else {
      mPosPerM = TABLE_6_4.endSpanMidMomentCoeff * nUlsKPa * lx * lx;
      mNegSolidPerM = Math.abs(TABLE_6_4.firstIntSupportMomentCoeff) * nUlsKPa * lx * lx;
    }

    const sRibPos = designFlexuralStrip({
      id: 'waf_rib_pos',
      label: '肋梁跨中 T 形截面底筋',
      labelEn: 'Waffle Rib Mid-Span T-Section Bot',
      momentKNmPerM: mPosPerM,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.barDiaX,
      barSpacingMm: sr,
      dEffMm: dxMm,
      hMm: inputs.thicknessMm,
      rhoMinPct,
      flange: {
        bEffMm: sr,
        bwMm: bw,
        hfMm: hf,
        barsPerRib: Math.max(1, Math.round(inputs.waffleBarsPerRib)),
      },
    });

    const sSolidNeg = designFlexuralStrip({
      id: 'waf_solid_neg',
      label: '柱頂實心區（Solid Head）頂部負筋',
      labelEn: 'Column Solid-Head Top Negative Steel',
      momentKNmPerM: mNegSolidPerM,
      fcu: inputs.fcu,
      fy,
      barPrefix: mainPrefix,
      barDia: inputs.topBarDia,
      barSpacingMm: inputs.topBarSpacingMm,
      dEffMm: dTopMm,
      hMm: inputs.thicknessMm,
      rhoMinPct,
    });

    strips.push(sRibPos, sSolidNeg);
    governingDeflStrip = sRibPos;

    mxLeftNeg = mNegSolidPerM;
    mxMidPos = mPosPerM;
    mxRightNeg = mNegSolidPerM;
    myLeftNeg = inputs.waffleDirection === 'two-way' ? mNegSolidPerM * 0.92 : 0;
    myMidPos = inputs.waffleDirection === 'two-way' ? mPosPerM * 0.92 : 0;
    myRightNeg = myLeftNeg;

    maxMomentKNmPerM = Math.max(mPosPerM, mNegSolidPerM);

    // Rib shear at edge of Solid Head (Cl. 6.1.4.4 Eq. 6.36: v = V / (bv * d))
    const solidHalfM = Math.min(lx * 0.45, inputs.solidHeadSizeMm / 2000);
    const vPerMAtRib =
      inputs.waffleDirection === 'two-way'
        ? Math.max(0.15, 0.5 * (shortSpan - 2 * solidHalfM)) * nUlsKPa * 0.85
        : Math.max(0.2, 0.55 * lx - solidHalfM) * nUlsKPa;
    const ribShearKN = vPerMAtRib * (sr / 1000);
    // At solid-head edge (hogging zone), TOP tension steel over dTopMm resists bending/shear (Cl. 6.1.4.4(b), Cl. 6.1.2.5(c)).
    const ribDEffMm = dTopMm;
    const ribTopSteelSource: 'explicit-per-rib' | 'from-top-bar-spacing' =
      inputs.waffleTopBarsPerRib !== undefined ? 'explicit-per-rib' : 'from-top-bar-spacing';
    const AsRibTopMm2 =
      inputs.waffleTopBarsPerRib !== undefined
        ? inputs.waffleTopBarsPerRib * barAreaMm2(inputs.topBarDia)
        : (barAreaMm2(inputs.topBarDia) * sr) / inputs.topBarSpacingMm;
    const ribShearStressMPa = (ribShearKN * 1000) / (bw * ribDEffMm);
    const ribNoLinks = calculateSlabTable63({
      fcu: inputs.fcu,
      AsEffectiveMm2: AsRibTopMm2,
      bMm: bw,
      dMm: ribDEffMm,
      qualifyingMinimumLinks: false,
    });
    const ribWithLinks = calculateSlabTable63({
      fcu: inputs.fcu,
      AsEffectiveMm2: AsRibTopMm2,
      bMm: bw,
      dMm: ribDEffMm,
      qualifyingMinimumLinks: true,
    });
    const ribVcMPa = ribNoLinks.vcMPa;
    const ribVrMPa = calcHkVr(inputs.fcu);
    const vMaxLim = Math.min(0.8 * Math.sqrt(inputs.fcu), 7.0);
    const ribAnchorageConfirmed = inputs.slabShearAnchorageConfirmed === true;
    const ribClassified = classifyRibShear({
      v: ribShearStressMPa,
      vcNoLinks: ribNoLinks.vcMPa,
      vcWithLinks: ribWithLinks.vcMPa,
      vr: ribVrMPa,
      vmax: vMaxLim,
      anchorageConfirmed: ribAnchorageConfirmed,
    });
    const ribShearStatus: WaffleCheckResult['ribShearStatus'] = ribClassified.status;
    const ribLinkDesignAsvPerS =
      ribShearStressMPa >= ribNoLinks.vcMPa
        ? (bw * Math.max(ribVrMPa, ribShearStressMPa - ribWithLinks.vcMPa)) / (0.87 * fyv)
        : 0;

    // Cl. 6.1.4.4(a) two-way waffle guard: check whether critical 1.5d punching perimeter extends beyond solid head into ribs
    const dColWaffle = inputs.thicknessMm - inputs.coverMm - inputs.topBarDia;
    const minSolidHeadForU1Mm = Math.max(inputs.colWidthXmm, inputs.colWidthYmm) + 3 * dColWaffle;
    const punchingCutsIntoRibs =
      inputs.waffleDirection === 'two-way' && inputs.solidHeadSizeMm < minSolidHeadForU1Mm;

    if (ribClassified.boundaryReview) {
      warnings.push('Cl. 6.1.4.4(g) 嚴格等號邊界覆核：肋抗剪 v = vc 不給予無箍筋 PASS；須配置肋箍筋或擴大實心頭。');
      warningsEn.push('Cl. 6.1.4.4(g) strict boundary review: rib shear v = vc does not earn no-links PASS; provide rib links or enlarge solid head.');
    }
    if (!ribAnchorageConfirmed) {
      warnings.push('密肋／井字板實心頭外緣頂筋 vc 為條件值：必須確認實配負彎矩頂筋延伸越過檢核截面 ≥ d 或符合錨固要求（Cl. 6.1.2.5(c) & Cl. 6.1.4.4(b)）。未確認時不作抗剪 PASS。');
      warningsEn.push('Waffle solid-head hogging rib vc is conditional: confirm provided top tension steel continues >= d beyond the checked section or satisfies anchorage (Cl. 6.1.2.5(c) & Cl. 6.1.4.4(b)). No PASS without confirmation.');
    }
    if (ribShearStressMPa >= ribVcMPa && ribShearStressMPa <= vMaxLim) {
      warnings.push(
        `實心頭外緣肋梁剪應力 v = ${ribShearStressMPa.toFixed(3)} MPa ≥ vc = ${ribVcMPa.toFixed(3)} MPa（Eq. 6.36 / Cl. 6.1.4.4(g)），須擴大實心頭（Solid Head）尺寸或於肋內設計並核實抗剪箍筋（設計參考 Asv/s = ${ribLinkDesignAsvPerS.toFixed(3)} mm²/mm）。`
      );
      warningsEn.push(
        `Rib shear stress at solid-head edge v = ${ribShearStressMPa.toFixed(3)} MPa >= vc = ${ribVcMPa.toFixed(3)} MPa (Eq. 6.36 / Cl. 6.1.4.4(g)); enlarge solid head or design/verify rib shear links (design aid Asv/s = ${ribLinkDesignAsvPerS.toFixed(3)} mm2/mm).`
      );
    }
    if (punchingCutsIntoRibs) {
      warnings.push(
        `雙向井字板實心頭寬度 ${inputs.solidHeadSizeMm} mm 小於首圈 1.5d 沖切周界所需最小實心範圍 ${minSolidHeadForU1Mm.toFixed(0)} mm（Cl. 6.1.4.4(a)）：沖切臨界周界已切入密肋區，不得以實心平板公式直接判定通過。`
      );
      warningsEn.push(
        `Two-way waffle solid head (${inputs.solidHeadSizeMm} mm) is smaller than minimum 1.5d punching zone ${minSolidHeadForU1Mm.toFixed(0)} mm (Cl. 6.1.4.4(a)): critical punching perimeter cuts into ribs.`
      );
    }

    maxShearKNPerM = vPerMAtRib;

    const lambdaS = stressBlockDepthFactor(inputs.fcu);
    waffleResult = {
      applicable: true,
      direction: inputs.waffleDirection,
      clearRibGapMm,
      ribDepthBelowFlangeMm,
      maxRibDepthMm,
      minToppingMm,
      ribSpacingOk,
      ribDepthOk,
      toppingOk,
      neutralAxisInFlange: lambdaS * sRibPos.xMm <= hf + 1e-4,
      ribShearKN,
      ribShearStressMPa,
      ribVcMPa,
      ribShearStatus,
      ribTensionFace: 'top',
      ribDEffMm,
      ribTopSteelSource,
      AsRibTopMm2,
      ribVcWithLinksMPa: ribWithLinks.vcMPa,
      vrMPa: ribVrMPa,
      ribShearRegime: ribClassified.regime,
      ribBoundaryReview: ribClassified.boundaryReview,
      ribAnchorageConfirmed,
      ribLinkDesignAsvPerS,
      minSolidHeadForU1Mm,
      punchingCutsIntoRibs,
      toppingMeshMinMm2PerM: 0.0012 * 1000 * hf, // Cl. 6.1.4.5(b): 0.12% of topping
      bwOverB,
    };
  }

  // ------------------------------------------------------------
  // SOLID SLAB LINEAR SHEAR CHECK (Cl. 6.1.3.5 Eq. 6.35 & Table 6.8)
  // ------------------------------------------------------------
  const slabVmaxMPa = Math.min(0.8 * Math.sqrt(inputs.fcu), 7.0);
  // At the governing one-way support use tension steel AND depth from that section:
  // cantilever / continuous: top steel; simply supported: anchored bottom steel.
  // Do not use flexural utilization governor or As required to manufacture capacity.
  const oneWayShearStrip = inputs.slabType === 'one-way'
    ? strips.find(s => s.id === (inputs.oneWaySupport === 'cantilever' ? 'ow_cant_top' : inputs.oneWaySupport === 'continuous' ? 'ow_cont_sup' : 'ow_ss_mid'))!
    : undefined;
  let shearStrip = oneWayShearStrip ?? strips[0];
  if (!shearStrip) {
    throw new Error('Missing flexural strip for slab linear shear check; silent fallback prohibited.');
  }
  let shearD = inputs.slabType === 'one-way' ? shearStrip.dEffMm : dxMm;
  let AsShearRefPerM = shearStrip.AsProvMm2PerM;
  let governingEdgeShearKNPerM = maxShearKNPerM;
  let slabShearStressMPa = (maxShearKNPerM * 1000) / (1000 * shearD);
  let solidSlabShear: SlabAnalysisResult['solidSlabShear'];
  if (inputs.slabType === 'one-way') {
    const noLinks = calculateSlabTable63({ fcu: inputs.fcu, AsEffectiveMm2: AsShearRefPerM, bMm: 1000, dMm: shearD });
    const withLinks = calculateSlabTable63({ fcu: inputs.fcu, AsEffectiveMm2: AsShearRefPerM, bMm: 1000, dMm: shearD, qualifyingMinimumLinks: true });
    const vrMPa = calcHkVr(inputs.fcu);
    const classified = classifySolidSlabShear({ v: slabShearStressMPa, vcNoLinks: noLinks.vcMPa, vcWithLinks: withLinks.vcMPa, vr: vrMPa, vmax: slabVmaxMPa, hMm: inputs.thicknessMm, anchorageConfirmed: inputs.slabShearAnchorageConfirmed === true });
    solidSlabShear = {
      ...noLinks, stripId: shearStrip.id, dMm: shearD, AsEffectiveMm2PerM: AsShearRefPerM,
      governingDirection: 'X',
      tensionFace: inputs.oneWaySupport === 'simply-supported' ? 'bottom' : 'top',
      anchorageConfirmed: inputs.slabShearAnchorageConfirmed === true,
      vcWithMinimumLinksMPa: withLinks.vcMPa, vrMPa,
      // A design aid only; no links have been provided or verified by this input model.
      linkDesignAsvPerS: slabShearStressMPa >= noLinks.vcMPa ? 1000 * Math.max(vrMPa, slabShearStressMPa - withLinks.vcMPa) / (0.87 * fyv) : 0,
      regime: classified.regime, boundaryReview: classified.boundaryReview,
    };
    if (classified.boundaryReview) {
      warnings.push('Table 6.8 等號邊界覆核：v=vc 不給無剪力筋 PASS；v=vc,links+vr 採較嚴設計箍筋分支。所有比較採未取整數值。');
      warningsEn.push('Table 6.8 strict-boundary review: v=vc does not earn no-links PASS; v=vc,links+vr uses the conservative designed-links branch. Unrounded comparisons only.');
    }
    if (!solidSlabShear.anchorageConfirmed) {
      warnings.push('單向板 vc 為條件值：必須確認實配受拉筋越過檢核截面至少 d，或於支承符合截斷及錨固要求（Cl. 6.1.2.5(c)、Sections 8–9）。未確認時不作抗剪 PASS。');
      warningsEn.push('One-way vc is conditional: confirm provided tension steel continues >= d beyond the section, or satisfies support curtailment/anchorage (Cl. 6.1.2.5(c), Sections 8–9). No verified shear PASS without confirmation.');
    }
    if (slabShearStressMPa > noLinks.vcMPa && inputs.thicknessMm >= 200 && slabShearStressMPa <= slabVmaxMPa) {
      warnings.push('無剪力筋實心板 v > vc：須設計及核實 Table 6.8 剪力筋；有最小箍筋的 vc 只作假設設計參考，不計作現有承載力。');
      warningsEn.push('Unlinked solid slab v > vc: design and verify Table 6.8 links. Linked vc is hypothetical only, not credited to the existing slab.');
    }
  } else if (inputs.slabType === 'two-way' && twoWaySummary) {
    const vrMPa = calcHkVr(inputs.fcu);
    const anchorageConfirmed = inputs.slabShearAnchorageConfirmed === true;
    const AsBotXProvPerM = (barAreaMm2(inputs.barDiaX) * 1000) / inputs.barSpacingXmm;
    const AsBotYProvPerM = (barAreaMm2(inputs.barDiaY) * 1000) / inputs.barSpacingYmm;
    const AsTopXProvPerM = (barAreaMm2(inputs.topBarDia) * 1000) / inputs.topBarSpacingMm;
    const AsTopYProvPerM = (barAreaMm2(topBarDiaY) * 1000) / topBarSpacingYmm;
    const edgeCandidates: {
      edgeId: SolidSlabEdgeShearCheck['edgeId'];
      label: string;
      labelEn: string;
      direction: 'X' | 'Y';
      tensionFace: 'top' | 'bottom';
      stripId: string;
      betaV: number;
      dMm: number;
      AsEffectiveMm2PerM: number;
      barLabel: string;
    }[] = [
      {
        edgeId: 'tw_x_cont',
        label: '短向連續邊（長邊支承 · X 頂筋）',
        labelEn: 'Short-Span Continuous Edge (Long Edge · X Top)',
        direction: 'X',
        tensionFace: 'top',
        stripId: 'tw_x_neg',
        betaV: twoWaySummary.betaVxCont,
        dMm: dTopMm,
        AsEffectiveMm2PerM: AsTopXProvPerM,
        barLabel: `${mainPrefix}${inputs.topBarDia}@${inputs.topBarSpacingMm}`,
      },
      {
        edgeId: 'tw_x_disc',
        label: '短向不連續邊（長邊支承 · X 底筋）',
        labelEn: 'Short-Span Discontinuous Edge (Long Edge · X Bottom)',
        direction: 'X',
        tensionFace: 'bottom',
        stripId: 'tw_x_pos',
        betaV: twoWaySummary.betaVxDisc,
        dMm: dxMm,
        AsEffectiveMm2PerM: AsBotXProvPerM,
        barLabel: `${mainPrefix}${inputs.barDiaX}@${inputs.barSpacingXmm}`,
      },
      {
        edgeId: 'tw_y_cont',
        label: '長向連續邊（短邊支承 · Y 頂筋）',
        labelEn: 'Long-Span Continuous Edge (Short Edge · Y Top)',
        direction: 'Y',
        tensionFace: 'top',
        stripId: 'tw_y_neg',
        betaV: twoWaySummary.betaVyCont,
        dMm: dTopYMm,
        AsEffectiveMm2PerM: AsTopYProvPerM,
        barLabel: `${mainPrefix}${topBarDiaY}@${topBarSpacingYmm}`,
      },
      {
        edgeId: 'tw_y_disc',
        label: '長向不連續邊（短邊支承 · Y 底筋）',
        labelEn: 'Long-Span Discontinuous Edge (Short Edge · Y Bottom)',
        direction: 'Y',
        tensionFace: 'bottom',
        stripId: 'tw_y_pos',
        betaV: twoWaySummary.betaVyDisc,
        dMm: dyMm,
        AsEffectiveMm2PerM: AsBotYProvPerM,
        barLabel: `${mainPrefix}${inputs.barDiaY}@${inputs.barSpacingYmm}`,
      },
    ];
    const edges: SolidSlabEdgeShearCheck[] = [];
    for (const c of edgeCandidates) {
      if (c.betaV <= 0) continue;
      const shearKNPerM = c.betaV * nUlsKPa * shortSpan;
      const vMPa = (shearKNPerM * 1000) / (1000 * c.dMm);
      const noLinks = calculateSlabTable63({ fcu: inputs.fcu, AsEffectiveMm2: c.AsEffectiveMm2PerM, bMm: 1000, dMm: c.dMm });
      const withLinks = calculateSlabTable63({ fcu: inputs.fcu, AsEffectiveMm2: c.AsEffectiveMm2PerM, bMm: 1000, dMm: c.dMm, qualifyingMinimumLinks: true });
      const classified = classifySolidSlabShear({
        v: vMPa,
        vcNoLinks: noLinks.vcMPa,
        vcWithLinks: withLinks.vcMPa,
        vr: vrMPa,
        vmax: slabVmaxMPa,
        hMm: inputs.thicknessMm,
        anchorageConfirmed,
      });
      edges.push({
        edgeId: c.edgeId,
        label: c.label,
        labelEn: c.labelEn,
        direction: c.direction,
        tensionFace: c.tensionFace,
        stripId: c.stripId,
        betaV: c.betaV,
        shearKNPerM,
        dMm: c.dMm,
        AsEffectiveMm2PerM: c.AsEffectiveMm2PerM,
        barLabel: c.barLabel,
        vMPa,
        ...noLinks,
        vcWithMinimumLinksMPa: withLinks.vcMPa,
        vrMPa,
        linkDesignAsvPerS: vMPa >= noLinks.vcMPa ? (1000 * Math.max(vrMPa, vMPa - withLinks.vcMPa)) / (0.87 * fyv) : 0,
        utilRatio: vMPa / noLinks.vcMPa,
        regime: classified.regime,
        status: classified.status,
        boundaryReview: classified.boundaryReview,
      });
    }
    if (edges.length === 0) {
      throw new Error('No active Table 6.7 shear edges found for two-way slab.');
    }
    const statusRank = { FAIL: 3, WARN: 2, PASS: 1 } as const;
    const govEdge = edges.reduce((best, cur) => {
      if (statusRank[cur.status] !== statusRank[best.status]) {
        return statusRank[cur.status] > statusRank[best.status] ? cur : best;
      }
      if (cur.utilRatio !== best.utilRatio) {
        return cur.utilRatio > best.utilRatio ? cur : best;
      }
      return cur.vMPa > best.vMPa ? cur : best;
    }, edges[0]);
    shearStrip = strips.find((s) => s.id === govEdge.stripId) ?? shearStrip;
    shearD = govEdge.dMm;
    AsShearRefPerM = govEdge.AsEffectiveMm2PerM;
    governingEdgeShearKNPerM = govEdge.shearKNPerM;
    slabShearStressMPa = govEdge.vMPa;
    solidSlabShear = {
      stripId: govEdge.stripId,
      governingEdgeId: govEdge.edgeId,
      governingDirection: govEdge.direction,
      tensionFace: govEdge.tensionFace,
      topSteelYSameAsX,
      edges,
      dMm: govEdge.dMm,
      AsEffectiveMm2PerM: govEdge.AsEffectiveMm2PerM,
      anchorageConfirmed,
      rhoRawPct: govEdge.rhoRawPct,
      rhoPct: govEdge.rhoPct,
      depthRaw: govEdge.depthRaw,
      depthFloor: govEdge.depthFloor,
      depthFactor: govEdge.depthFactor,
      fcuShear: govEdge.fcuShear,
      strengthFactor: govEdge.strengthFactor,
      vcMPa: govEdge.vcMPa,
      vcWithMinimumLinksMPa: govEdge.vcWithMinimumLinksMPa,
      vrMPa,
      linkDesignAsvPerS: govEdge.linkDesignAsvPerS,
      regime: govEdge.regime,
      boundaryReview: govEdge.boundaryReview,
    };
    if (edges.some((e) => e.boundaryReview)) {
      warnings.push('Table 6.8 等號邊界覆核：v=vc 不給無剪力筋 PASS；v=vc,links+vr 採較嚴設計箍筋分支。所有比較採未取整數值。');
      warningsEn.push('Table 6.8 strict-boundary review: v=vc does not earn no-links PASS; v=vc,links+vr uses the conservative designed-links branch. Unrounded comparisons only.');
    }
    if (!anchorageConfirmed) {
      warnings.push('雙向板逐邊 vc 為條件值：必須確認各邊實配受拉筋越過檢核截面至少 d，或於支承符合截斷及錨固要求（Cl. 6.1.2.5(c)、Sections 8–9）。未確認時不作抗剪 PASS。');
      warningsEn.push('Two-way per-edge vc is conditional: confirm provided tension steel at each checked edge continues >= d beyond the section, or satisfies support curtailment/anchorage (Cl. 6.1.2.5(c), Sections 8–9). No verified shear PASS without confirmation.');
    }
    if (govEdge.vMPa >= govEdge.vcMPa && inputs.thicknessMm >= 200 && govEdge.vMPa <= slabVmaxMPa) {
      warnings.push(`無剪力筋雙向實心板主控邊（${govEdge.edgeId}）v ≥ vc：須設計及核實 Table 6.8 剪力筋；有最小箍筋的 vc 只作假設設計參考，不計作現有承載力。`);
      warningsEn.push(`Unlinked two-way solid slab governing edge (${govEdge.edgeId}) has v >= vc: design and verify Table 6.8 links. Linked vc is hypothetical only, not credited to the existing slab.`);
    }
  }
  if (waffleResult.applicable) {
    slabShearStressMPa = waffleResult.ribShearStressMPa;
  }
  const slabVcMPa = waffleResult.applicable
    ? waffleResult.ribVcMPa
    : solidSlabShear?.vcMPa ?? calcTable63Vc(inputs.fcu, AsShearRefPerM, 1000 * shearD, shearD, false);
  const slabShearStatus: 'PASS' | 'WARN' | 'FAIL' =
    waffleResult.applicable
      ? waffleResult.ribShearStatus
      : solidSlabShear
      ? classifySolidSlabShear({ v: slabShearStressMPa, vcNoLinks: solidSlabShear.vcMPa, vcWithLinks: solidSlabShear.vcWithMinimumLinksMPa, vr: solidSlabShear.vrMPa, vmax: slabVmaxMPa, hMm: inputs.thicknessMm, anchorageConfirmed: solidSlabShear.anchorageConfirmed }).status
      : slabShearStressMPa > slabVmaxMPa || (slabShearStressMPa > slabVcMPa && inputs.thicknessMm < 200)
      ? 'FAIL'
      : slabShearStressMPa > slabVcMPa
      ? 'WARN'
      : 'PASS';

  if (slabShearStatus === 'FAIL' && slabShearStressMPa > slabVcMPa && inputs.thicknessMm < 200) {
    warnings.push(
      `板線剪應力 v = ${slabShearStressMPa.toFixed(2)} MPa > vc = ${slabVcMPa.toFixed(2)} MPa 且板厚 h = ${inputs.thicknessMm} mm < 200 mm，依 Cl. 9.3.2 不可設置抗剪箍筋，須增加板厚。`
    );
    warningsEn.push(
      `Slab shear stress v = ${slabShearStressMPa.toFixed(2)} MPa > vc = ${slabVcMPa.toFixed(2)} MPa with h = ${inputs.thicknessMm} mm < 200 mm (shear links prohibited per Cl. 9.3.2).`
    );
  }

  // ------------------------------------------------------------
  // PUNCHING SHEAR CHECK (Flat Slab & Two-Way Waffle Solid Head)
  // ------------------------------------------------------------
  const punchingApplicable =
    inputs.slabType === 'flat-slab' ||
    (inputs.slabType === 'waffle' && inputs.waffleDirection === 'two-way');
  const hAtColMm =
    inputs.slabType === 'flat-slab' && inputs.hasDropPanel
      ? inputs.thicknessMm + inputs.dropExtraDepthMm
      : inputs.thicknessMm;
  const dTopColXMm = hAtColMm - inputs.coverMm - inputs.topBarDia / 2;
  const dTopColYMm = hAtColMm - inputs.coverMm - inputs.topBarDia - topBarDiaY / 2;
  const dAtColMm = 0.5 * (dTopColXMm + dTopColYMm);
  const AsTopColXPerM = (barAreaMm2(inputs.topBarDia) * 1000) / inputs.topBarSpacingMm;
  const AsTopColYPerM = (barAreaMm2(topBarDiaY) * 1000) / topBarSpacingYmm;
  const AsTopAvgPerM = 0.5 * (AsTopColXPerM + AsTopColYPerM);

  const punching = solvePunchingShear({
    inputs,
    nUlsKPa,
    dTopColXMm,
    dTopColYMm,
    dAtColMm,
    hAtColMm,
    AsTopAvgPerM,
    topSteelYSameAsX,
    fyv,
    applicable: punchingApplicable,
  });

  if (punching.applicable && punching.multiOpeningUnsupported) {
    warnings.push(
      `開孔數量 openingCount = ${inputs.openingCount}：本檢核僅支援單一矩形開孔精確射線扣減（Cl. 6.1.5.7(g) Fig. 6.14）；多孔情況列為 NOT_ASSESSED，須另行專項計算。`
    );
    warningsEn.push(
      `openingCount = ${inputs.openingCount}: exact Fig. 6.14 ray deduction supports a single rectangular opening only; multi-opening punching is NOT_ASSESSED.`
    );
  }
  if (punching.applicable && punching.wafflePunchingCutsIntoRibs) {
    warnings.push(
      `雙向井字板沖切周界超出實心頭（${inputs.solidHeadSizeMm} mm）並切入密肋區（Cl. 6.1.4.4(a)）：沖切列為 NOT_ASSESSED，須擴大實心頭或進行專項肋剪力分配設計。`
    );
    warningsEn.push(
      `Two-way waffle punching perimeter extends beyond solid head (${inputs.solidHeadSizeMm} mm) into ribs (Cl. 6.1.4.4(a)): punching is NOT_ASSESSED.`
    );
  }
  if (punching.applicable && punching.boundaryReview) {
    warnings.push('Cl. 6.1.5.7(d) 嚴格等號邊界覆核：v = vc 不給予無沖切箍筋 PASS，進入 Eq. 6.44 設計參考分支。');
    warningsEn.push('Cl. 6.1.5.7(d) strict boundary review: v = vc does not earn no-links PASS; routed to Eq. 6.44 design-aid branch.');
  }
  if (punching.applicable && !punching.anchorageConfirmed) {
    warnings.push('沖切 vc 為條件值：必須確認柱周雙向頂筋位於柱帶寬度並延伸越過檢核周界至少 d（Cl. 6.1.5.7(c)）。未確認時不作沖切 PASS。');
    warningsEn.push('Punching vc is conditional: confirm orthogonal top tension steel is within column strip and extends >= d beyond checked perimeter (Cl. 6.1.5.7(c)). No PASS without confirmation.');
  }
  if (punching.applicable && punching.linksRequired && !punching.thicknessUnder200Block && !punching.over2VcFailure) {
    warnings.push('沖切箍筋輸出僅為設計參考（WARN）：未輸入實配箍筋佈置（首圈 0.5d 承擔 ≥40%、圈距 ≤0.75d、周向支距 ≤1.5d、至少兩圈，Cl. 6.1.5.7(f)），不可作已核驗 PASS。');
    warningsEn.push('Punching link output is a design aid only (WARN): installed link layout (first ring 0.5d >=40%, spacing <=0.75d, circumferential <=1.5d, >=2 rings, Cl. 6.1.5.7(f)) is not modelled; never a verified PASS.');
  }
  if (punching.applicable && punching.thicknessUnder200Block) {
    warnings.push(
      `沖切剪應力 v₁ > vc 但柱周板厚 ${hAtColMm} mm ≤ 200 mm：依 Cl. 6.1.5.7(e) & Cl. 9.3.2 嚴禁於 ≤ 200 mm 薄板配置沖切抗剪箍筋！`
    );
    warningsEn.push(
      `Punching stress v1 > vc but h = ${hAtColMm} mm <= 200 mm: punching links are prohibited per Cl. 6.1.5.7(e) & Cl. 9.3.2.`
    );
  }
  if (punching.applicable && punching.over2VcFailure) {
    warnings.push(
      `首圈 1.5d 沖切應力超過 2·vc 上限（Cl. 6.1.5.7(e) Eq. 6.45 不適用），須增厚樓板、加設柱帽托板或採用專項抗剪栓釘。`
    );
    warningsEn.push(
      `First perimeter (1.5d) punching stress exceeds 2*vc cap (Eq. 6.45 inapplicable); thicken slab or add drop panel.`
    );
  }
  if (punching.applicable && punching.vMaxFaceMPa > punching.vMaxLimitMPa) {
    warnings.push(
      `柱面最大沖切應力 vmax = ${punching.vMaxFaceMPa.toFixed(2)} MPa 超出 Eq. 6.42 壓碎限值 ${punching.vMaxLimitMPa.toFixed(2)} MPa！`
    );
    warningsEn.push(
      `Column-face punching stress vmax = ${punching.vMaxFaceMPa.toFixed(2)} MPa exceeds Eq. 6.42 crushing limit ${punching.vMaxLimitMPa.toFixed(2)} MPa.`
    );
  }

  // ------------------------------------------------------------
  // SLS DEFLECTION CHECK (Cl. 7.3.4 Table 7.3, 7.4, 7.5)
  // ------------------------------------------------------------
  const deflStrip = governingDeflStrip ?? strips[0];
  const deflD = deflStrip.dEffMm;
  const actualSpanOverD = (governingSpanM * 1000) / Math.max(1, deflD);
  const basicRatioTable73 = lookupTable73BasicRatio(deflSupport, bwOverB);
  const longSpanFactor =
    deflSupport !== 'cantilever' && governingSpanM > 10.0 ? 10.0 / governingSpanM : 1.0;
  const flatSlabDropFactor =
    inputs.slabType === 'flat-slab' &&
    inputs.applyFlatSlab09Factor &&
    !(flatSlabSummary?.dropQualifiesMoment ?? false)
      ? 0.9
      : 1.0;

  const serviceStressFsMPa = Math.min(
    (2 / 3) * fy,
    ((2 / 3) * fy * Math.max(deflStrip.AsReqMm2PerM, 1)) / Math.max(deflStrip.AsProvMm2PerM, 1)
  );
  const tensionModTable74 = calcTable74TensionFactor(
    deflStrip.momentKNmPerM,
    1000,
    deflD,
    serviceStressFsMPa
  );
  const compModTable75 = calcTable75CompFactor(0, 1000, deflD);
  const allowableSpanOverD =
    basicRatioTable73 * longSpanFactor * flatSlabDropFactor * tensionModTable74 * compModTable75;
  const deflUtil = actualSpanOverD / Math.max(0.1, allowableSpanOverD);

  // Reference long-term deflection estimate (for 3D deformed mesh & L/250 gauge)
  const limitL250Mm = (governingSpanM * 1000) / 250;
  const estDeflectionMm = limitL250Mm * deflUtil * 0.78;
  const deflStatus: SlabDeflectionResult['status'] =
    deflUtil > 1.0 ? 'FAIL' : deflUtil > 0.9 ? 'WARN' : 'PASS';

  if (deflStatus === 'FAIL') {
    warnings.push(
      `SLS 跨高比 l/d = ${actualSpanOverD.toFixed(1)} 超出容許上限 ${allowableSpanOverD.toFixed(1)}（Table 7.3–7.4），請增厚樓板或加密跨中底筋以降低使用應力 fs。`
    );
    warningsEn.push(
      `SLS span/effective-depth ratio l/d = ${actualSpanOverD.toFixed(1)} exceeds allowable ${allowableSpanOverD.toFixed(1)} (Table 7.3-7.4).`
    );
  }

  const deflection: SlabDeflectionResult = {
    governingSpanM,
    governingSpanLabel,
    dEffMm: deflD,
    actualSpanOverD,
    basicRatioTable73,
    longSpanFactor,
    flatSlabDropFactor,
    tensionModTable74,
    compModTable75,
    serviceStressFsMPa,
    allowableSpanOverD,
    utilRatio: deflUtil,
    estDeflectionMm,
    limitL250Mm,
    status: deflStatus,
  };

  // ------------------------------------------------------------
  // SLS CRACK CONTROL (Cl. 9.3.1.1(b) DTS & Cl. 7.2.3 Eq. 7.1-7.2)
  // ------------------------------------------------------------
  const maxAllowSpacingMainMm = Math.min(3 * inputs.thicknessMm, 400); // HKCP-2020 Cl. 9.3.1.1(b)
  const maxAllowSpacingSecMm = Math.min(3.5 * inputs.thicknessMm, 450);
  const actualSpacingMainMm =
    inputs.slabType === 'waffle'
      ? Math.max(40, (inputs.ribWidthMm - 2 * inputs.coverMm) / Math.max(1, inputs.waffleBarsPerRib))
      : inputs.slabType === 'one-way' && inputs.oneWaySupport === 'cantilever'
      ? inputs.topBarSpacingMm
      : inputs.barSpacingXmm;
  const actualSpacingSecMm = inputs.barSpacingYmm;
  const dtsSpacingOk =
    actualSpacingMainMm <= maxAllowSpacingMainMm &&
    (inputs.slabType === 'waffle' || actualSpacingSecMm <= maxAllowSpacingSecMm);

  const slsRatio = nUlsKPa > 1e-4 ? nSlsKPa / nUlsKPa : 0.7;
  const crackStrip = deflStrip;
  const crackDia =
    inputs.slabType === 'one-way' && inputs.oneWaySupport === 'cantilever'
      ? inputs.topBarDia
      : inputs.barDiaX;
  const crackBMm = inputs.slabType === 'waffle' ? inputs.ribSpacingMm : 1000;
  const crackBtMm = inputs.slabType === 'waffle' ? inputs.ribWidthMm : 1000;
  const crackAsProvMm2 =
    inputs.slabType === 'waffle'
      ? Math.max(1, Math.round(inputs.waffleBarsPerRib)) * barAreaMm2(inputs.barDiaX)
      : crackStrip.AsProvMm2PerM;
  const crackCalc = calcDirectCrackWidth({
    Msls_kNmPerM: crackStrip.momentKNmPerM * slsRatio,
    bMm: crackBMm,
    btMm: crackBtMm,
    hMm: inputs.thicknessMm,
    dMm: crackStrip.dEffMm,
    coverMm: inputs.coverMm,
    barDia: crackDia,
    barSpacingMm: actualSpacingMainMm,
    AsProvMm2: crackAsProvMm2,
    fcu: inputs.fcu,
    crackLimitMm: inputs.crackLimitMm,
  });

  // Generate crack width vs bar spacing curve for SLS visualization tab
  const spacingCurve: { spacingMm: number; wkMm: number }[] = [];
  for (let sp = 75; sp <= 350; sp += 25) {
    const asAtSp =
      inputs.slabType === 'waffle'
        ? crackAsProvMm2
        : (barAreaMm2(crackDia) * 1000) / sp;
    const pt = calcDirectCrackWidth({
      Msls_kNmPerM: crackStrip.momentKNmPerM * slsRatio,
      bMm: crackBMm,
      btMm: crackBtMm,
      hMm: inputs.thicknessMm,
      dMm: crackStrip.dEffMm,
      coverMm: inputs.coverMm,
      barDia: crackDia,
      barSpacingMm: sp,
      AsProvMm2: asAtSp,
      fcu: inputs.fcu,
      crackLimitMm: inputs.crackLimitMm,
    });
    spacingCurve.push({ spacingMm: sp, wkMm: pt.wkMm });
  }

  const directCrackOk = crackCalc.wkMm <= inputs.crackLimitMm;
  const crackStatus: SlabCrackResult['status'] =
    !directCrackOk || !dtsSpacingOk
      ? 'FAIL'
      : crackCalc.wkMm > 0.85 * inputs.crackLimitMm
      ? 'WARN'
      : 'PASS';

  if (!dtsSpacingOk) {
    warnings.push(
      `鋼筋間距超出 HKCP-2020 Cl. 9.3.1.1(b) 上限（主筋 ≤ min(3h, 400) = ${maxAllowSpacingMainMm} mm；次筋 ≤ ${maxAllowSpacingSecMm} mm）。`
    );
    warningsEn.push(
      `Bar spacing exceeds HKCP-2020 Cl. 9.3.1.1(b) limit (main <= min(3h, 400) = ${maxAllowSpacingMainMm} mm; sec <= ${maxAllowSpacingSecMm} mm).`
    );
  }
  if (!directCrackOk) {
    warnings.push(
      `直接計算設計表面裂縫寬度 wk = ${crackCalc.wkMm.toFixed(3)} mm 超出容許限值 ${inputs.crackLimitMm.toFixed(2)} mm（Cl. 7.2.3 Eq. 7.1）。`
    );
    warningsEn.push(
      `Calculated surface crack width wk = ${crackCalc.wkMm.toFixed(3)} mm exceeds limit ${inputs.crackLimitMm.toFixed(2)} mm (Cl. 7.2.3 Eq. 7.1).`
    );
  }

  const cracking: SlabCrackResult = {
    maxAllowSpacingMainMm,
    maxAllowSpacingSecMm,
    actualSpacingMainMm,
    actualSpacingSecMm,
    dtsSpacingOk,
    acrMm: crackCalc.acrMm,
    xCrackedMm: crackCalc.xCrackedMm,
    eps1: crackCalc.eps1,
    epsM: crackCalc.epsM,
    wkMm: crackCalc.wkMm,
    wkLimitMm: inputs.crackLimitMm,
    directCrackOk,
    spacingCurve,
    status: crackStatus,
  };

  // ------------------------------------------------------------
  // STATION PROFILES FOR INTERACTIVE X / Y BMD & SFD
  // ------------------------------------------------------------
  const isCant = inputs.slabType === 'one-way' && inputs.oneWaySupport === 'cantilever';
  const stationsX = buildStripStations(
    lx,
    nUlsKPa,
    mxLeftNeg,
    mxMidPos,
    mxRightNeg,
    isCant,
    estDeflectionMm
  );
  const stationsY = buildStripStations(
    ly,
    nUlsKPa,
    myLeftNeg,
    myMidPos,
    myRightNeg,
    false,
    estDeflectionMm * (inputs.slabType === 'one-way' ? 0.15 : 0.85)
  );

  // Governing flexural strip & overall status
  const governingStrip = strips.reduce(
    (best, cur) => (cur.utilRatio > best.utilRatio ? cur : best),
    strips[0]
  );

  const anyFail =
    strips.some((s) => s.status === 'FAIL') ||
    slabShearStatus === 'FAIL' ||
    (punching.applicable && punching.status === 'FAIL') ||
    (waffleResult.applicable &&
      (!waffleResult.ribSpacingOk ||
        !waffleResult.ribDepthOk ||
        !waffleResult.toppingOk ||
        waffleResult.ribShearStatus === 'FAIL')) ||
    deflection.status === 'FAIL' ||
    cracking.status === 'FAIL' ||
    flatSlabSummary?.edgeMtOk === false;

  const anyWarn =
    strips.some((s) => s.status === 'WARN') ||
    slabShearStatus === 'WARN' ||
    (punching.applicable && punching.status === 'WARN') ||
    (waffleResult.applicable && waffleResult.ribShearStatus === 'WARN') ||
    deflection.status === 'WARN' ||
    cracking.status === 'WARN' ||
    warnings.length > 0;

  // Local calculations below are diagnostics only for held models. Never
  // let a local PASS (or zero link demand) communicate a global safe design.
  const overallStatus: SlabAnalysisResult['overallStatus'] = anyFail ? 'FAIL'
    : isSlabShearRelianceHeld(inputs) || (punching.applicable && punching.status === 'NOT_ASSESSED')
    ? 'NOT_ASSESSED'
    : anyWarn
    ? 'WARN'
    : 'PASS';

  // ------------------------------------------------------------
  // HK BD CoP TRACEABLE STEPS (EXACT CLAUSE, EQUATION & PDF PAGE)
  // ------------------------------------------------------------
  const classicalOneWay = inputs.slabType === 'one-way' && inputs.oneWaySupport !== 'continuous';
  const steps: TraceableStep[] = [
    {
      stepId: 'slab.load',
      category: 'LOAD',
      title: '樓板 ULS / SLS 設計荷載組合',
      titleEn: 'Slab ULS & SLS Design Load Combination',
      symbol: 'n_{ULS}',
      value: nUlsKPa,
      unit: 'kN/m² (kPa)',
      sourcePages: [11],
      formulaLatex: String.raw`n_{\text{ULS}} = \gamma_g G_k + \gamma_q Q_k`,
      substitutionLatex: String.raw`G_k = ${selfWeightKPa.toFixed(3)} + ${inputs.gkFinishesKPa.toFixed(3)} = ${gkTotalKPa.toFixed(3)},\; n_{\text{ULS}} = 1.4(${gkTotalKPa.toFixed(3)}) + 1.6(${qkKPa.toFixed(3)}) = ${nUlsKPa.toFixed(3)}\text{ kN/m}^2`,
      status: 'INFO',
      note: `自重 ${inputs.includeSelfWeight ? 'ON／計入' : 'OFF／不計入'}：等效厚度 ${equivThicknessM.toFixed(6)} m × 24.5 kN/m³（DIL 2011，2021 版，Appendix A，印刷 p.20／PDF p.24）；計入值 ${selfWeightKPa.toFixed(3)} kN/m²。1.0 m 分析板帶 w = n × 1.0 m = ${loadWorkings.current.stripLineLoadKNPerM.toFixed(3)} kN/m，是量綱換算，不是全板或每肋荷載。${inputs.slabType === 'waffle' ? '井字板採均勻重複肋單元，未另計柱頂實心頭、柱帽或托板附加體積。' : '未另計柱帽或托板附加體積。'}`,
      noteEn: `Self-weight ${inputs.includeSelfWeight ? 'ON' : 'OFF'}: equivalent thickness ${equivThicknessM.toFixed(6)} m × 24.5 kN/m³ (DIL 2011, 2021 Ed., Appendix A, printed p.20 / PDF p.24); included value ${selfWeightKPa.toFixed(3)} kN/m². Analytical 1.0 m strip: w = n × 1.0 m = ${loadWorkings.current.stripLineLoadKNPerM.toFixed(3)} kN/m; dimensional conversion, not whole-panel or per-rib loading. Extra solid-head, column-head and drop-panel volumes are not separately included.`,
      copSource: makeCopRef(
        'Section 2 — Design Load Combinations',
        'Cl. 2.3.2.1',
        25,
        undefined,
        'Table 2.1 (printed p.11; PDF p.25)',
        'Combination 1, adverse dead and imposed gravity UDL only; not all ULS combinations or a signed/beneficial-load envelope.'
      ),
    },
    {
      stepId: 'slab.moment.dist',
      category: 'FLEXURE',
      title:
        inputs.slabType === 'two-way'
          ? '雙向板彎矩係數與板帶分配（Table 6.5 / 6.6）'
          : inputs.slabType === 'flat-slab'
          ? '無梁樓蓋柱帶／跨中帶彎矩分配（Table 6.4 & 6.10）'
          : inputs.slabType === 'waffle'
          ? '井字／密肋板 T 形肋梁與實心頭彎矩'
          : classicalOneWay
          ? `單向${isCant ? '懸臂支座' : '簡支跨中'}彎矩與剪力（經典靜力學）`
          : '單向板設計彎矩與剪力（Table 6.4）',
      titleEn:
        inputs.slabType === 'two-way'
          ? 'Two-Way Slab Moment Coefficients (Table 6.5 / 6.6)'
          : inputs.slabType === 'flat-slab'
          ? 'Flat Slab Column & Middle Strip Moments (Table 6.4 & 6.10)'
          : inputs.slabType === 'waffle'
          ? 'Waffle / Ribbed Slab Flexural Distribution (Cl. 6.1.4.2)'
          : classicalOneWay
          ? `One-Way ${isCant ? 'Cantilever Root' : 'Simply Supported Midspan'} Moment & Shear (Classical Statics)`
          : 'One-Way Slab Design Moments & Shears (Table 6.4)',
      symbol: 'M_{\\max}',
      value: maxMomentKNmPerM.toFixed(2),
      unit: 'kNm/m',
      formulaKind: classicalOneWay ? 'numerical' : undefined,
      sourcePages: classicalOneWay ? [52] : undefined,
      formulaLatex:
        classicalOneWay
          ? isCant
            ? String.raw`M_{\mathrm{root}}=-w_{\mathrm{strip}}L^2/2,\quad V_{\mathrm{root}}=w_{\mathrm{strip}}L`
            : String.raw`M_{\mathrm{mid}}=w_{\mathrm{strip}}L^2/8,\quad V_{\mathrm{end}}=w_{\mathrm{strip}}L/2`
          : inputs.slabType === 'two-way'
          ? inputs.twoWayCase === 'table65_simply_supported'
            ? String.raw`m_{sx} = \alpha_{sx} n l_x^2,\quad m_{sy} = \alpha_{sy} n l_x^2`
            : String.raw`m_{sx} = \beta_{sx} n l_x^2,\quad m_{sy} = \beta_{sy} n l_x^2,\quad v_{sx} = \beta_{vx} n l_x`
          : inputs.slabType === 'flat-slab'
          ? String.raw`M_{\text{col}}^- = ${flatSlabSummary?.negColPct.toFixed(0)}\% M^-,\; M_{\text{col}}^+ = ${flatSlabSummary?.posColPct.toFixed(0)}\% M^+`
          : String.raw`M = \beta \cdot n_{\text{ULS}} l^2, \quad K = \frac{M}{b d^2 f_{cu}} \le K'`,
      substitutionLatex:
        classicalOneWay
          ? String.raw`w_{\mathrm{strip}}=${nUlsKPa.toFixed(3)}\,\mathrm{kN/m^2}\times1.0\,\mathrm m=${loadWorkings.current.stripLineLoadKNPerM.toFixed(3)}\,\mathrm{kN/m},\quad L=${lx.toFixed(3)}\,\mathrm m,\quad M=${isCant ? '-' : ''}${loadWorkings.current.stripLineLoadKNPerM.toFixed(3)}\times${lx.toFixed(3)}^2/${isCant ? '2' : '8'}=${(isCant ? -maxMomentKNmPerM : maxMomentKNmPerM).toFixed(3)}\,\mathrm{kN\,m},\quad V=${loadWorkings.current.stripLineLoadKNPerM.toFixed(3)}\times${lx.toFixed(3)}${isCant ? '' : '/2'}=${maxShearKNPerM.toFixed(3)}\,\mathrm{kN}`
          : inputs.slabType === 'two-way' && twoWaySummary
          ? String.raw`l_y/l_x = ${twoWaySummary.ratioLyOverLx.toFixed(2)},\; \beta_{sx}^+ = ${twoWaySummary.betaSxPos.toFixed(3)},\; \beta_{sx}^- = ${twoWaySummary.betaSxNeg.toFixed(3)} \Rightarrow M_{\max} = ${maxMomentKNmPerM.toFixed(2)}\text{ kNm/m}`
          : String.raw`M_{\max} = ${maxMomentKNmPerM.toFixed(2)}\text{ kNm/m},\; K = ${governingStrip.K.toFixed(4)} \le K' = ${governingStrip.Kprime.toFixed(3)}`,
      status: classicalOneWay ? 'INFO' : governingStrip.K <= governingStrip.Kprime ? 'PASS' : 'FAIL',
      note:
        classicalOneWay
          ? '經典靜力學：單向板、全跨均布、1.0 m 分析板帶。彎矩 kN·m／剪力 kN 是該板帶作用；除以 1.0 m 板寬才是 kN·m/m／kN/m。懸臂支座負號表示上部受拉；結果摘要保留彎矩幅值。Cl. 6.1.3.2(a) 是彈性分析依據，不是上述公式的規範式號或 Table 6.4 查值；此步不代表設計 PASS。'
          : inputs.slabType === 'two-way' && twoWaySummary
          ? `依 Fig. 6.6 劃分中間板帶（0.75l）與邊緣板帶（0.125l）；不連續角部抗扭配筋需求 ${twoWaySummary.cornerTorsionAsMm2PerM.toFixed(0)} mm²/m；Table 6.7 傳遞至長邊梁最大剪力 ${twoWaySummary.beamLoadLongEdgeKNPerM.toFixed(1)} kN/m。`
          : inputs.slabType === 'flat-slab' && flatSlabSummary
          ? `柱上板帶寬 ${(flatSlabSummary.colStripWidthXmm / 1000).toFixed(2)} m、跨中板帶寬 ${(flatSlabSummary.midStripWidthXmm / 1000).toFixed(2)} m；依 Cl. 6.1.5.3(a) 柱帶負筋之 2/3 須集中配置於柱心半寬範圍。`
          : `主控板帶「${governingStrip.label}」有效深度 d = ${governingStrip.dEffMm.toFixed(1)} mm、內力臂 z = ${governingStrip.zMm.toFixed(1)} mm。`,
      noteEn:
        classicalOneWay
          ? 'Classical statics for a one-way full-span UDL on an analytical 1.0 m strip. M (kN·m) and V (kN) are strip actions; divide by 1.0 m width for kN·m/m and kN/m. Cantilever root sign denotes hogging; summary retains magnitude. Cl. 6.1.3.2(a) supports elastic analysis; these are not numbered code equations or Table 6.4 lookups, nor a design PASS.'
          : inputs.slabType === 'two-way' && twoWaySummary
          ? `Middle strip 0.75l / edge strip 0.125l per Fig. 6.6; corner torsion steel = ${twoWaySummary.cornerTorsionAsMm2PerM.toFixed(0)} mm2/m; Table 6.7 beam shear = ${twoWaySummary.beamLoadLongEdgeKNPerM.toFixed(1)} kN/m.`
          : `Governing strip "${governingStrip.labelEn}": d = ${governingStrip.dEffMm.toFixed(1)} mm, z = ${governingStrip.zMm.toFixed(1)} mm.`,
      copSource: makeCopRef(
        'Section 6 — ULS Slabs',
        inputs.slabType === 'two-way'
          ? 'Cl. 6.1.3.3(b)–(d)'
          : inputs.slabType === 'flat-slab'
          ? 'Cl. 6.1.5.2(c) & Cl. 6.1.5.3'
          : inputs.slabType === 'waffle'
          ? 'Cl. 6.1.4.2–6.1.4.3'
          : classicalOneWay ? 'Cl. 6.1.3.2(a) — elastic analysis basis only' : 'Cl. 6.1.3.2(d)',
        inputs.slabType === 'two-way' ? 54 : inputs.slabType === 'flat-slab' ? 67 : inputs.slabType === 'waffle' ? 61 : classicalOneWay ? 66 : 67,
        inputs.slabType === 'two-way' ? 'Eq. 6.24 – 6.34' : inputs.slabType === 'flat-slab' ? 'Eq. 6.37 – 6.39' : undefined,
        inputs.slabType === 'two-way'
          ? 'Table 6.5, Table 6.6 & Table 6.7'
          : inputs.slabType === 'flat-slab'
          ? 'Table 6.4, Table 6.10 & Fig. 6.9'
          : inputs.slabType === 'waffle'
          ? 'Table 6.9'
          : classicalOneWay ? undefined : 'Table 6.4'
      ),
    },
    {
      stepId: 'slab.flexure.as',
      category: 'FLEXURE',
      title: `主控板帶抗彎配筋校核（${governingStrip.label}）`,
      titleEn: `Governing Strip Flexural Rebar (${governingStrip.labelEn})`,
      symbol: 'A_{s,\\text{req}} / A_{s,\\text{prov}}',
      value: `${Math.max(governingStrip.AsReqMm2PerM, governingStrip.AsMinMm2PerM).toFixed(0)} / ${governingStrip.AsProvMm2PerM.toFixed(0)}`,
      unit: 'mm²/m',
      sourcePages: solidSlabShear ? [47, 58, 136, 139] : undefined,
      formulaLatex: String.raw`A_{s,\text{req}} = \frac{M}{0.87 f_y z},\quad A_{s,\min} = ${rhoBasePct}\%\cdot \alpha_{\min} b h,\quad \alpha_{\min} = \max\!\left(\frac{40 f_{cu}^{2/3}}{f_y}, 1.0\right)`,
      substitutionLatex: String.raw`\alpha_{\min} = ${alphaMin.toFixed(3)} \Rightarrow \rho_{\min} = ${rhoMinPct.toFixed(3)}\%,\; A_{s,\text{req}} = ${governingStrip.AsReqMm2PerM.toFixed(0)},\; A_{s,\text{prov}} (${governingStrip.barLabel}) = ${governingStrip.AsProvMm2PerM.toFixed(0)}\text{ mm}^2/\text{m}`,
      status: governingStrip.status,
      note: `利用率 ${(governingStrip.utilRatio * 100).toFixed(1)}%（香港規範高強混凝土 C60+ 會自動透過 αmin 放大最低含鋼率）。`,
      noteEn: `Utilization ${(governingStrip.utilRatio * 100).toFixed(1)}% (HKCP-2020 alpha_min automatically scales As,min for C60+ concrete).`,
      copSource: makeCopRef(
        'Section 6 & 9 — Flexure & Min Steel',
        'Cl. 6.1.3.4 & Cl. 9.3.1.1(a)',
        inputs.slabType === 'one-way' ? 153 : 138,
        undefined,
        inputs.slabType === 'one-way' ? 'Cl.9.3.1.1(a) (printed p.139 / PDF p.153); Table 9.1 Note 2 (printed p.136 / PDF p.150)' : 'Table 9.1 Note 2 (alpha_min)'
      ),
    },
  ];

  // Waffle geometry & Eq. 6.36 rib shear step
  if (solidSlabShear) {
    const isTwoWaySolid = inputs.slabType === 'two-way';
    steps.splice(1, 0, {
      stepId: 'slab.geometry.depth', category: 'FLEXURE',
      title: isTwoWaySolid ? '雙向板截面與雙向有效深度（先幾何後抗彎）' : '單向板截面與有效深度（先幾何後抗彎）',
      titleEn: isTwoWaySolid ? 'Two-Way Section & Orthogonal Effective Depths' : 'One-Way Section & Effective Depth',
      symbol: 'd', value: shearD, unit: 'mm', formulaKind: 'geometry-load', sourcePages: [58],
      formulaLatex: isTwoWaySolid
        ? String.raw`d_x=h-c-\phi_x/2,\; d_y=h-c-\phi_x-\phi_y/2,\; d_{\text{top},x}=h-c-\phi_{\text{top},x}/2,\; d_{\text{top},y}=h-c-\phi_{\text{top},x}-\phi_{\text{top},y}/2`
        : String.raw`d=h-c-\phi/2`,
      substitutionLatex: isTwoWaySolid
        ? String.raw`d_x=${dxMm},\; d_y=${dyMm},\; d_{\text{top},x}=${dTopMm},\; d_{\text{top},y}=${dTopYMm}\,\mathrm{mm}\;(\text{gov }${solidSlabShear.governingEdgeId}: d=${shearD}\,\mathrm{mm})`
        : String.raw`d=${inputs.thicknessMm}-${inputs.coverMm}-${(inputs.oneWaySupport === 'simply-supported' ? inputs.barDiaX : inputs.topBarDia)}/2=${shearD}\,\mathrm{mm},\quad b=1000\,\mathrm{mm}`,
      status: 'INFO',
      note: isTwoWaySolid
        ? `幾何推導（無隱性夾值）；各邊按實際受拉面採用有效深度（連續邊頂筋、不連續邊底筋；外層 X、內層 Y）。${solidSlabShear.topSteelYSameAsX ? '未單獨輸入 Y 向頂筋，暫同 X 向頂筋。' : '已採獨立 Y 向頂筋參數。'}`
        : '幾何推導；採對應支承受拉鋼筋層。簡支底筋、連續／懸臂頂筋。',
      noteEn: isTwoWaySolid
        ? `Geometric derivation (no silent clamping); each edge uses its actual tension layer (top at continuous edges, bottom at discontinuous edges; outer X, inner Y). ${solidSlabShear.topSteelYSameAsX ? 'Y top steel omitted and explicitly equated to X top steel.' : 'Independent Y top steel parameters applied.'}`
        : 'Geometric derivation using the support tension layer: bottom for simple support, top for continuous/cantilever.',
      copSource: makeCopRef('Section 6 — Solid Slab Section', 'Cl. 6.1.3.4 — beam flexural methods; geometry is derived', 72),
    });
    steps.splice(3, 0, {
      stepId: 'slab.flexure.primary', category: 'FLEXURE',
      title: `主向抗彎數值鏈（${shearStrip.label}）`, titleEn: `Primary Direction Flexural Chain (${shearStrip.labelEn})`,
      symbol: 'A_s', value: shearStrip.AsReqMm2PerM, unit: 'mm²/m', sourcePages: [47, 58, 139],
      formulaLatex: String.raw`K=M/(bd^2f_{cu}),\quad K_d=\min(K,K'),\quad z=\min(0.95d,d(0.5+\sqrt{0.25-K_d/0.9})),\quad A_s=M/(0.87f_yz),\quad \text{valid singly reinforced only if }K\le K'`,
      substitutionLatex: String.raw`M=${shearStrip.momentKNmPerM.toFixed(6)}\,\mathrm{kNm/m},\quad d=${shearD},\quad K=${shearStrip.K.toFixed(8)},\quad K'=${shearStrip.Kprime},\quad z=${shearStrip.zMm.toFixed(6)},\quad x=${shearStrip.xMm.toFixed(6)},\quad A_{s,req}=${shearStrip.AsReqMm2PerM.toFixed(6)},\quad A_{s,min}=${shearStrip.AsMinMm2PerM.toFixed(6)},\quad A_{s,prov}=${AsShearRefPerM.toFixed(6)}`,
      status: shearStrip.status,
      note: `先檢 K≤K'；本鏈為 ${shearStrip.id}，其後全板帶控制摘要可能由分佈筋控制，不能用控制利用率板帶替代剪力截面鋼筋。K>K' 為 FAIL，本引擎未完成雙筋板設計。`,
      noteEn: `Check K<=K' first. This chain is ${shearStrip.id}; the following overall strip-utilization summary can be governed by distribution steel, not the shear-section steel. K>K' fails; doubly reinforced slab design is not completed.`,
      copSource: makeCopRef('Section 6 — Solid Slab Flexure', 'Cl. 6.1.3.4 referring to Cl. 6.1.2.4(c)', 61, 'Eq. 6.7–6.12', 'Solid slab printed p.58 / PDF p.72; minimum steel Cl.9.3.1.1(a), printed p.139 / PDF p.153'),
    });
  }

  if (waffleResult.applicable) {
    steps.push({
      stepId: 'slab.waffle.geom',
      category: 'SHEAR',
      title: '井字／密肋板幾何規則與 Eq. 6.36 肋梁抗剪',
      titleEn: 'Waffle / Ribbed Geometry (Cl. 6.1.4.1) & Rib Shear (Eq. 6.36)',
      symbol: 'v_{\\text{rib}} / v_c',
      value: `${waffleResult.ribShearStressMPa.toFixed(3)} / ${waffleResult.ribVcMPa.toFixed(3)}`,
      unit: 'MPa',
      sourcePages: [48, 49, 60, 61, 62],
      formulaLatex: String.raw`s_r \le 1500,\; h_{\text{rib}} \le 4 b_w,\; h_f \ge \max(50, s_{\text{clear}}/10),\; v = \frac{V_{\text{rib}}}{b_v d_{\text{top}}},\; v < v_c\text{ (no links, Cl. 6.1.4.4(g))}`,
      substitutionLatex: String.raw`s_r=${inputs.ribSpacingMm},\; h_{\text{rib}}=${waffleResult.ribDepthBelowFlangeMm}\le ${waffleResult.maxRibDepthMm},\; h_f=${inputs.toppingMm}\ge ${waffleResult.minToppingMm.toFixed(0)},\; v=\frac{${(waffleResult.ribShearKN * 1000).toFixed(2)}}{${inputs.ribWidthMm}\times ${(waffleResult.ribDEffMm ?? dTopMm).toFixed(1)}}=${waffleResult.ribShearStressMPa.toFixed(6)}\,\mathrm{MPa},\; v_c=${waffleResult.ribVcMPa.toFixed(6)}\,\mathrm{MPa}`,
      status:
        !waffleResult.ribSpacingOk || !waffleResult.ribDepthOk || !waffleResult.toppingOk
          ? 'FAIL'
          : waffleResult.ribShearStatus,
      workingGroups: [
        {
          id: 'waffle-hogging-steel',
          title: '① 實心頭外緣負彎矩受拉頂筋 / Solid-Head Edge Hogging Top Steel',
          note: `${waffleResult.ribTopSteelSource === 'explicit-per-rib' ? '採明確指定每肋頂筋枝數' : '由頂部負筋間距按肋距 sr 折算每肋頂筋'}；${waffleResult.ribAnchorageConfirmed ? '已確認延伸／錨固假設（非幾何驗證）' : '延伸／錨固未確認，vc 僅為條件值'}。不誤用跨中底筋。`,
          lines: [
            String.raw`d_{\text{top}}=h-c-\phi_{\text{top}}/2=${inputs.thicknessMm}-${inputs.coverMm}-${inputs.topBarDia}/2=${(waffleResult.ribDEffMm ?? dTopMm).toFixed(1)}\,\mathrm{mm}`,
            String.raw`A_{s,\text{top,rib}}=${(waffleResult.AsRibTopMm2 ?? 0).toFixed(3)}\,\mathrm{mm^2/rib},\quad b_v=b_w=${inputs.ribWidthMm}\,\mathrm{mm}`,
          ],
        },
        {
          id: 'waffle-rib-shear-check',
          title: '② Eq. 6.36 肋剪力與 Cl. 6.1.4.4(g) 嚴格 v < vc 判定',
          note: `${waffleResult.ribShearRegime ?? 'NO_LINKS'}${waffleResult.ribBoundaryReview ? '（等號邊界覆核：不給無箍筋 PASS）' : ''}${waffleResult.punchingCutsIntoRibs ? `；雙向井字板實心頭 ${inputs.solidHeadSizeMm} mm < 1.5d 需求 ${waffleResult.minSolidHeadForU1Mm?.toFixed(0)} mm（Cl. 6.1.4.4(a)）` : ''}`,
          lines: [
            String.raw`V_{\text{rib}}=${waffleResult.ribShearKN.toFixed(4)}\,\mathrm{kN/rib},\quad v=${waffleResult.ribShearStressMPa.toFixed(6)}\,\mathrm{MPa},\quad v_c=${waffleResult.ribVcMPa.toFixed(6)}\,\mathrm{MPa}`,
            String.raw`v_{c,\text{links}}=${(waffleResult.ribVcWithLinksMPa ?? 0).toFixed(6)}\,\mathrm{MPa},\quad v_r=${(waffleResult.vrMPa ?? 0).toFixed(6)}\,\mathrm{MPa},\quad (A_{sv}/s)_{\text{design aid}}=${(waffleResult.ribLinkDesignAsvPerS ?? 0).toFixed(6)}\,\mathrm{mm^2/mm}`,
          ],
        },
      ],
      note: `實心頭外緣負彎矩區採用頂部實配受拉筋與 d_top（Cl. 6.1.4.4(b)(g)，嚴格 v < vc）；中性軸位於${waffleResult.neutralAxisInFlange ? '面層翼緣內（按矩形寬翼緣計算）' : '肋腹內（已自動切換 T 形截面翼緣＋肋腹雙分項）'}；面層焊網最低要求 ${waffleResult.toppingMeshMinMm2PerM.toFixed(0)} mm²/m（雙向 0.12%，間距 ≤ ${(inputs.ribSpacingMm / 2).toFixed(0)} mm，Cl. 6.1.4.5(b)）。`,
      noteEn: `Hogging solid-head edge uses provided top tension steel and d_top (Cl. 6.1.4.4(b)(g), strict v < vc); neutral axis is ${waffleResult.neutralAxisInFlange ? 'within flange' : 'in rib web (T-beam split applied)'}; topping fabric min = ${waffleResult.toppingMeshMinMm2PerM.toFixed(0)} mm2/m (0.12% each way, spacing <= ${(inputs.ribSpacingMm / 2).toFixed(0)} mm).`,
      copSource: makeCopRef(
        'Section 6 — Ribbed & Waffle Slabs',
        'Cl. 6.1.4.1, Cl. 6.1.4.4(a)(b)(g) & Cl. 6.1.4.5',
        76,
        'Eq. 6.36',
        'Table 6.3 (printed p.49 / PDF p.63); Table 6.9 (printed p.61 / PDF p.75); Cl. 6.1.4.4 (printed p.62 / PDF p.76)'
      ),
    });
  }

  // Punching Shear Step (Flat Slab & Two-Way Waffle)
  if (punching.applicable) {
    const p1 = punching.perimeters[1];
    steps.push({
      stepId: 'slab.punching',
      category: 'SHEAR',
      title: '多圈沖切抗剪與開孔折減檢核（Eq. 6.40–6.45）',
      titleEn: 'Multi-Perimeter Punching Shear & Opening Check (Eq. 6.40–6.45)',
      symbol: 'v_1 / v_c',
      value: `${(p1?.vMPa ?? 0).toFixed(3)} / ${punching.vcMPa.toFixed(3)}`,
      unit: 'MPa',
      sourcePages: [49, 62, 71, 72, 73, 74, 75, 76, 140],
      formulaLatex: String.raw`d_{\text{top,avg}}=\tfrac{1}{2}(d_{\text{top},x}+d_{\text{top},y}),\; V_{\text{eff}} = \beta V_t,\; v_{\max} = \frac{V_{\text{eff}}}{u_0 d} \le \min(0.8\sqrt{f_{cu}}, 7.0),\; v_1 = \frac{V_{\text{eff}}}{u_1 d} < v_c`,
      substitutionLatex: String.raw`d_{\text{top,avg}}=${punching.dEffMm.toFixed(1)}\,\mathrm{mm},\; V_{\text{eff}} = ${punching.betaMomentFactor.toFixed(3)} \times ${punching.Vt_kN.toFixed(2)} = ${punching.Veff_kN.toFixed(2)}\,\mathrm{kN},\; u_1=${(p1?.uEffMm ?? 0).toFixed(1)}\,\mathrm{mm}\Rightarrow v_1=${(p1?.vMPa ?? 0).toFixed(6)},\; v_c=${punching.vcMPa.toFixed(6)}\,\mathrm{MPa}`,
      status: punching.status,
      workingGroups: [
        {
          id: 'punching-top-steel',
          title: '① 柱周雙向頂筋與有效深度 / Orthogonal Column Top Steel & Effective Depth (Cl. 6.1.5.7(c))',
          note: `${punching.topSteelYSameAsX ? 'Y 向頂筋未單獨指定，明確按同 X 向頂筋計' : '採獨立 X / Y 雙向頂筋'}；${punching.anchorageConfirmed ? '已確認柱帶集中與延伸 ≥ d 假設（非詳圖驗證）' : '未確認延伸／柱帶集中，vc 僅為條件值，不判 PASS'}。`,
          lines: [
            String.raw`h_{\text{col}}=${punching.hAtColMm}\,\mathrm{mm},\; d_{\text{top},x}=${(punching.dTopColXMm ?? 0).toFixed(1)},\; d_{\text{top},y}=${(punching.dTopColYMm ?? 0).toFixed(1)}\Rightarrow d_{\text{top,avg}}=${punching.dEffMm.toFixed(2)}\,\mathrm{mm}`,
            String.raw`A_{s,\text{top,avg}}=${(punching.AsTopAvgPerM ?? 0).toFixed(2)}\,\mathrm{mm^2/m}\Rightarrow v_c=${punching.vcMPa.toFixed(6)}\,\mathrm{MPa},\; v_r=${punching.vrMPa.toFixed(6)}\,\mathrm{MPa}`,
          ],
        },
        {
          id: 'punching-perimeters',
          title: '② 精確矩形周界射線開孔扣減與嚴格判定 / Exact Fig. 6.14 Opening Deduction & Strict v < vc',
          note: `嚴格判定：v < vc 免箍筋（Cl. 6.1.5.7(d)），h ≤ 200 mm 禁箍筋（Cl. 6.1.5.7(e)）；未建實配箍筋佈置模型，需箍筋區段僅作設計指引（WARN）。${punching.multiOpeningUnsupported ? '多孔：NOT_ASSESSED。' : ''}${punching.wafflePunchingCutsIntoRibs ? '雙向井字板周界切入密肋區（Cl. 6.1.4.4(a)）：NOT_ASSESSED。' : ''}`,
          lines: [
            String.raw`u_{1,\text{gross}}=${(p1?.uGrossMm ?? 0).toFixed(2)},\; \Delta u_{\text{open}}=${(p1?.uOpeningDeductMm ?? 0).toFixed(2)}\Rightarrow u_{1,\text{eff}}=${(p1?.uEffMm ?? 0).toFixed(2)}\,\mathrm{mm}`,
            String.raw`v_{\max}=${punching.vMaxFaceMPa.toFixed(6)}\le ${punching.vMaxLimitMPa.toFixed(6)},\; v_1=${(p1?.vMPa ?? 0).toFixed(6)}\,\mathrm{MPa}\;[${p1?.regime ?? 'SAFE_NO_LINKS'}]`,
          ],
        },
        ...(punching.dropEdgeCheck
          ? [
              {
                id: 'punching-drop-edge',
                title: '③ 托板外緣 1.5 d_slab,top 沖切 / Drop-Panel Outer Perimeter (Explicit Outer Top Steel)',
                note: '採普通板段頂層平均深度 d_slab,top,avg 與用戶實配外緣頂筋（已移除 0.75 估算與底筋誤用），並依 Fig. 6.14 精確扣減外緣開孔。',
                lines: [
                  String.raw`d_{\text{slab,top,avg}}=${punching.dropEdgeCheck.dSlabMm.toFixed(2)}\,\mathrm{mm},\; A_{s,\text{drop-edge,avg}}=${(punching.dropEdgeCheck.AsDropEdgeAvgPerM ?? 0).toFixed(2)}\,\mathrm{mm^2/m}`,
                  String.raw`u_{\text{drop,gross}}=${(punching.dropEdgeCheck.uDropGrossMm ?? punching.dropEdgeCheck.uDropMm).toFixed(2)},\; \Delta u_{\text{open}}=${(punching.dropEdgeCheck.uDropOpeningDeductMm ?? 0).toFixed(2)}\Rightarrow u_{\text{drop,eff}}=${punching.dropEdgeCheck.uDropMm.toFixed(2)}\,\mathrm{mm}`,
                  String.raw`v_{\text{drop}}=${punching.dropEdgeCheck.vDropMPa.toFixed(6)}\,\mathrm{MPa},\; v_{c,\text{slab}}=${punching.dropEdgeCheck.vcSlabMPa.toFixed(6)}\,\mathrm{MPa}\;[${punching.dropEdgeCheck.status}]`,
                ],
              },
            ]
          : []),
      ],
      note: `${punching.openingWithin6d ? `已依 Fig. 6.14 精確矩形周界射線交段扣除 6d 內開孔（${punching.openingAngleDeg.toFixed(1)}°，扣減 ${(p1?.uOpeningDeductMm ?? 0).toFixed(1)} mm；未啟用無證據小孔豁免）；` : ''}${punching.linksRequired ? `須設計並核實 ${punching.perimeters.filter((r) => r.sumAsvReqMm2 > 0).length} 圈沖切箍筋（設計參考總需求 ΣAsv = ${punching.totalAsvReqMm2.toFixed(0)} mm²，含 vr = ${punching.vrMPa.toFixed(2)} MPa 下限；非實配核驗 PASS）。` : `首圈 1.5d 滿足嚴格 v₁ < vc（${punching.anchorageConfirmed ? '已確認頂筋延伸' : '須確認頂筋延伸方能 PASS'}）。`}`,
      noteEn: `${punching.openingWithin6d ? `Exact Fig. 6.14 rectangular ray opening deduction applied (${punching.openingAngleDeg.toFixed(1)} deg, -${(p1?.uOpeningDeductMm ?? 0).toFixed(1)} mm; unverified small-hole exemption withheld); ` : ''}${punching.linksRequired ? `Design aid only (WARN): punching links required across ${punching.perimeters.filter((r) => r.sumAsvReqMm2 > 0).length} perimeters (ΣAsv = ${punching.totalAsvReqMm2.toFixed(0)} mm2, vr = ${punching.vrMPa.toFixed(2)} MPa floor; installed layout unverified).` : `Strict v1 < vc at 1.5d perimeter (${punching.anchorageConfirmed ? 'anchorage confirmed' : 'confirm anchorage for PASS'}).`}`,
      copSource: makeCopRef(
        'Section 6 — Flat Slab Punching Shear',
        'Cl. 6.1.5.6 – Cl. 6.1.5.7(a)–(h) & Cl. 9.3.2',
        87,
        'Eq. 6.40 – 6.45',
        'Table 6.3 (printed p.49/PDF p.63); Cl. 6.1.5.6–6.1.5.7 & Fig. 6.14–6.15 (printed p.71–76/PDF p.85–90); Cl. 9.3.2 (printed p.140/PDF p.154)'
      ),
    });
  } else if (!waffleResult.applicable) {
    // Solid slab linear shear check
    steps.push({
      stepId: 'slab.linear.shear',
      category: 'SHEAR',
      title: solidSlabShear?.edges
        ? `雙向實心樓板逐邊線抗剪檢核（Table 6.7 & Eq. 6.35 · 主控 ${solidSlabShear.governingEdgeId}）`
        : '實心樓板線抗剪強度檢核（Eq. 6.35）',
      titleEn: solidSlabShear?.edges
        ? `Two-Way Solid Slab Per-Edge Linear Shear (Table 6.7 & Eq. 6.35 · Gov. ${solidSlabShear.governingEdgeId})`
        : 'Solid Slab Linear Shear Check (Eq. 6.35)',
      symbol: 'v / v_c',
      value: `${slabShearStressMPa.toFixed(2)} / ${slabVcMPa.toFixed(2)}`,
      unit: 'MPa',
      sourcePages: solidSlabShear ? (solidSlabShear.edges ? [48, 49, 59, 60, 140] : [48, 49, 60, 140]) : undefined,
      formulaLatex: solidSlabShear
        ? String.raw`v=V/(bd),\quad v_c=\frac{0.79}{1.25}\rho^{1/3}k_d k_f,\quad \rho=\min(3,\max(0.15,100A_{s,eff}/bd)),\quad k_d=\max(0.67,(400/d)^{1/4}),\quad k_f=\begin{cases}1&f_{cu}\le25\\(\min(f_{cu},80)/25)^{1/3}&f_{cu}>25\end{cases}`
        : String.raw`v = \frac{V}{b d},\quad v_c=\text{conditional Table 6.3 (model on hold)},\quad v\le\min(0.8\sqrt{f_{cu}},7.0)`,
      substitutionLatex: String.raw`v = \frac{${(governingEdgeShearKNPerM * 1000).toFixed(3)}}{1000 \times ${shearD.toFixed(1)}} = ${slabShearStressMPa.toFixed(6)}\text{ MPa},\quad v_c = ${slabVcMPa.toFixed(6)}\text{ MPa}`,
      status: slabShearStatus,
      workingGroups: solidSlabShear ? [
        ...(solidSlabShear.edges ? [{
          id: 'two-way-per-edge',
          title: '⓪ Table 6.7 雙向板逐邊剪力與有效截面配對 / Per-Edge Shear & Tension-Layer Pairing',
          note: `主控邊 ${solidSlabShear.governingEdgeId}（方向 ${solidSlabShear.governingDirection}，受拉面 ${solidSlabShear.tensionFace}）；按最嚴狀態 → 最高 v/vc 選定，非僅取 max(Vx, Vy)。`,
          lines: solidSlabShear.edges.map((e) =>
            String.raw`\text{${e.edgeId}}\;(${e.direction}/${e.tensionFace}):\;\beta_v=${e.betaV.toFixed(4)},\;V=${e.shearKNPerM.toFixed(4)}\,\mathrm{kN/m},\;d=${e.dMm.toFixed(1)}\,\mathrm{mm},\;A_{s,eff}=${e.AsEffectiveMm2PerM.toFixed(2)}\,\mathrm{mm^2/m}\Rightarrow v=${e.vMPa.toFixed(6)},\;v_c=${e.vcMPa.toFixed(6)}\,\mathrm{MPa}\;[${e.status}]`
          ),
        }] : []),
        { id: 'effective-steel', title: '① 同截面實配受拉筋 / Effective provided tension steel', note: `${solidSlabShear.stripId}; ${solidSlabShear.anchorageConfirmed ? '已確認延伸／錨固假設；非幾何驗證' : '延伸／錨固未確認，vc 僅為條件值'}`, lines: [String.raw`A_{s,eff}=${AsShearRefPerM.toFixed(6)}\,\mathrm{mm^2/m},\quad d=${shearD.toFixed(3)}\,\mathrm{mm}`, String.raw`\rho=\min(3,\max(0.15,${solidSlabShear.rhoRawPct.toFixed(6)}))=${solidSlabShear.rhoPct.toFixed(6)}`] },
        { id: 'table63-guards', title: '② Table 6.3 Notes 1–3（無剪力筋）', lines: [String.raw`k_d=\max(0.67,${solidSlabShear.depthRaw.toFixed(6)})=${solidSlabShear.depthFactor.toFixed(6)}`, String.raw`f_{cu,s}=\min(${inputs.fcu},80)=${solidSlabShear.fcuShear},\quad k_f=${solidSlabShear.strengthFactor.toFixed(6)},\quad \gamma_m=1.25`, String.raw`v_c=(0.79/1.25)(${solidSlabShear.rhoPct.toFixed(6)})^{1/3}(${solidSlabShear.depthFactor.toFixed(6)})(${solidSlabShear.strengthFactor.toFixed(6)})=${slabVcMPa.toFixed(6)}\,\mathrm{MPa}`] },
        { id: 'demand-regime', title: '③ 需求／上限／剪力筋設計參考', note: `${solidSlabShear.regime}; 未提供已驗證剪力筋，不自動換用有箍筋承載力。`, lines: [String.raw`v=${slabShearStressMPa.toFixed(6)},\quad v_c=${slabVcMPa.toFixed(6)},\quad v_{max}=\min(0.8\sqrt{${inputs.fcu}},7)=${slabVmaxMPa.toFixed(6)}\,\mathrm{MPa}`, String.raw`v_{c,links}=${solidSlabShear.vcWithMinimumLinksMPa.toFixed(6)},\quad v_r=${solidSlabShear.vrMPa.toFixed(6)}\,\mathrm{MPa},\quad (A_{sv}/s)_{design\ aid}=${solidSlabShear.linkDesignAsvPerS.toFixed(6)}\,\mathrm{mm^2/mm}`] },
      ] : undefined,
      note: solidSlabShear ? '無剪力筋分支；實配受拉筋不是所需 As。Table 6.8 及 Cl. 9.3.2：厚度 <200 mm 不應採剪力筋。未減去支承近區荷載、未作近支承 vc 增強；取支承反力為保守全剪力。假設有最小箍筋時 kd 下限為 1，必須另核實箍筋實配／錨固／間距。' : '本類板線剪力仍未核對 Table 6.3／方向配對；不作規範已驗證聲明。',
      noteEn: solidSlabShear ? 'No-links branch; effective PROVIDED tension steel, not required As. Table 6.8 / Cl. 9.3.2 advise against links for h<200 mm. Full support reaction used without near-support reduction/enhancement. Hypothetical minimum-link branch has kd>=1; actual links, anchorage and spacing need separate verification.' : 'Corrected Table 6.3 constants; section/directional pairing remains on hold. Engineering reliance prohibited.',
      copSource: makeCopRef(
        'Section 6 — Solid Slab Shear',
        'Cl. 6.1.3.5(a)–(b) & Cl. 9.3.2',
        74,
        'Eq. 6.35',
        solidSlabShear?.edges
          ? 'Table 6.3 Notes 1–3 (printed p.49 / PDF p.63); Table 6.7 (printed p.59 / PDF p.73); Table 6.8 (printed p.60 / PDF p.74); Cl.9.3.2 (printed p.140 / PDF p.154)'
          : 'Table 6.3 Notes 1–3 (printed p.49 / PDF p.63); Table 6.8 (printed p.60 / PDF p.74); Cl.9.3.2 (printed p.140 / PDF p.154)',
        solidSlabShear?.edges
          ? 'Audited two-way solid slab per-edge shear; provided tension steel effective/anchored at each edge, no links credited, full Table 6.7 edge reaction without enhancement.'
          : 'Audited one-way solid slab only; provided tension steel effective/anchored, no links credited, full support reaction without enhancement.'
      ),
    });
  }

  // SLS Deflection Step
  steps.push({
    stepId: 'slab.sls.deflection',
    category: 'SLS',
    title: 'SLS 撓度跨高比檢核（Table 7.3–7.5）',
    titleEn: 'SLS Span/Effective Depth Ratio (Table 7.3–7.5)',
    symbol: 'l / d',
    value: `${actualSpanOverD.toFixed(1)} / ${allowableSpanOverD.toFixed(1)}`,
    unit: deflStatus,
    formulaLatex: String.raw`\left(\frac{l}{d}\right)_{\text{allow}} = \left(\frac{l}{d}\right)_{\text{basic}} \cdot k_{\text{long}} \cdot k_{\text{drop}} \cdot M_{\text{tens}} \cdot M_{\text{comp}}`,
    substitutionLatex: String.raw`\left(\frac{l}{d}\right)_{\text{act}} = ${actualSpanOverD.toFixed(1)} \le ${basicRatioTable73.toFixed(1)} \times ${longSpanFactor.toFixed(2)} \times ${flatSlabDropFactor.toFixed(2)} \times ${tensionModTable74.toFixed(2)} = ${allowableSpanOverD.toFixed(1)}\; (f_s = ${serviceStressFsMPa.toFixed(0)}\text{ MPa})`,
    status: deflStatus,
    note: `控制跨度：${governingSpanLabel}（${governingSpanM.toFixed(2)} m）；估算長期參考撓度 ≈ ${estDeflectionMm.toFixed(1)} mm（L/250 = ${limitL250Mm.toFixed(1)} mm）。${inputs.slabType === 'flat-slab' && flatSlabDropFactor < 1 ? '已依香港工程慣例對無有效托板（< l/3）之無梁樓蓋套用 0.9 折減。' : ''}`,
    noteEn: `Governing span: ${governingSpanLabel} (${governingSpanM.toFixed(2)} m); ref deflection ~ ${estDeflectionMm.toFixed(1)} mm (L/250 = ${limitL250Mm.toFixed(1)} mm).`,
    copSource: makeCopRef(
        'Section 7 — SLS Deflection',
        'Cl. 7.3.4.2 – Cl. 7.3.4.5',
        inputs.slabType === 'one-way' || inputs.slabType === 'two-way' ? 121 : 107,
        undefined,
        'Table 7.3, Table 7.4 & Table 7.5'
      ),
  });

  // SLS Crack Width & HK Spacing Step
  steps.push({
    stepId: 'slab.sls.cracking',
    category: 'SLS',
    title: 'SLS 裂縫寬度與香港最大間距檢核（Eq. 7.1–7.2）',
    titleEn: 'SLS Crack Width (Eq. 7.1–7.2) & HK Max Spacing (Cl. 9.3.1.1)',
    symbol: 'w_k',
    value: `${crackCalc.wkMm.toFixed(3)} / ${inputs.crackLimitMm.toFixed(2)}`,
    unit: 'mm',
    formulaLatex: String.raw`w_k = \frac{3 a_{cr} \varepsilon_m}{1 + 2\left(\frac{a_{cr} - c_{\min}}{h - x}\right)},\quad s_{\max,\text{main}} = \min(3h, 400\text{ mm})`,
    substitutionLatex: String.raw`a_{cr}=${crackCalc.acrMm.toFixed(1)}\text{ mm},\; x=${crackCalc.xCrackedMm.toFixed(1)}\text{ mm},\; \varepsilon_m=${(crackCalc.epsM * 1e3).toFixed(3)}\times 10^{-3} \Rightarrow w_k = ${crackCalc.wkMm.toFixed(3)}\text{ mm}`,
    status: crackStatus,
    note: `香港 Cl. 9.3.1.1(b) 主筋最大間距限值 ${maxAllowSpacingMainMm} mm（實配 ${actualSpacingMainMm.toFixed(0)} mm），較 BS 8110 的 750 mm 嚴格；次筋限值 ${maxAllowSpacingSecMm} mm。`,
    noteEn: `HKCP-2020 Cl. 9.3.1.1(b) max spacing: main <= ${maxAllowSpacingMainMm} mm (prov ${actualSpacingMainMm.toFixed(0)} mm), sec <= ${maxAllowSpacingSecMm} mm.`,
    copSource: makeCopRef(
        'Section 7 & 9 — Crack Control',
        'Cl. 7.2.2 – Cl. 7.2.3 & Cl. 9.3.1.1(b)',
        inputs.slabType === 'one-way' || inputs.slabType === 'two-way' ? 117 : 103,
        'Eq. 7.1 & Eq. 7.2',
        'Cl. 9.3.1.1 (printed p.139 / PDF p.153)'
      ),
  });

  const mainRebarLabelX =
    inputs.slabType === 'waffle'
      ? `${Math.round(inputs.waffleBarsPerRib)}${mainPrefix}${inputs.barDiaX}/rib`
      : `${mainPrefix}${inputs.barDiaX}-${Math.round(inputs.barSpacingXmm)}`;
  const mainRebarLabelY = `${mainPrefix}${inputs.barDiaY}-${Math.round(inputs.barSpacingYmm)}`;
  const topRebarLabel = `${mainPrefix}${inputs.topBarDia}-${Math.round(inputs.topBarSpacingMm)} (${linkPrefix}${inputs.punchLinkDia} links)`;

  return {
    slabType: inputs.slabType,
    shearRelianceHold: isSlabShearRelianceHeld(inputs) ? { incidentId: 'D2-SLAB-01', status: 'NOT_ASSESSED', diagnosticOnly: true, engineeringReliancePermitted: false } : undefined,
    loadWorkings,
    selfWeightKPa,
    gkTotalKPa,
    qkKPa,
    nUlsKPa,
    nSlsKPa,
    dxMm,
    dyMm,
    alphaMin,
    rhoMinPct,
    strips,
    governingStrip,
    maxMomentKNmPerM,
    maxShearKNPerM,
    slabShearStressMPa,
    slabVcMPa,
    slabVmaxMPa,
    slabShearStatus,
    solidSlabShear,
    twoWay: twoWaySummary,
    flatSlab: flatSlabSummary,
    punching,
    waffle: waffleResult,
    deflection,
    cracking,
    stationsX,
    stationsY,
    mainRebarLabelX,
    mainRebarLabelY,
    topRebarLabel,
    overallStatus,
    warnings,
    warningsEn,
    steps,
  };
}
