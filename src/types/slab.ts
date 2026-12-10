import type {
  ConcreteGrade,
  HkBarDia,
  SpanCount,
  SteelGrade,
  TraceableResultLike,
} from './structural';

export type SlabType = 'one-way' | 'two-way' | 'flat-slab' | 'waffle' | 'transfer-slab';

export type OneWaySupportType = 'simply-supported' | 'cantilever' | 'continuous';

/**
 * HKCP-2020 Cl. 6.1.3.3 Table 6.6 & Table 6.7 — 9 restrained panel cases + Table 6.5 unrestrained.
 */
export type TwoWayCaseId =
  | 'case1_interior'
  | 'case2_one_short_disc'
  | 'case3_one_long_disc'
  | 'case4_two_adj_disc'
  | 'case5_two_short_disc'
  | 'case6_two_long_disc'
  | 'case7_three_disc_one_long_cont'
  | 'case8_three_disc_one_short_cont'
  | 'case9_four_disc_restrained'
  | 'table65_simply_supported';

export type ColumnLocationType = 'internal' | 'edge' | 'corner';

export type WaffleDirectionType = 'two-way' | 'one-way';

export interface SlabInputs {
  slabType: SlabType;
  // Plan spans (lx = shorter / primary span in m, ly = longer / transverse span in m)
  lxM: number;
  lyM: number;
  thicknessMm: number; // h (mm) — for waffle: overall depth H (mm)
  coverMm: number;     // Nominal bottom/top cover (mm)

  // One-way specific
  oneWaySupport: OneWaySupportType;
  oneWaySpanCount: SpanCount;

  // Two-way specific (Table 6.5 / 6.6 / 6.7)
  twoWayCase: TwoWayCaseId;

  // Flat Slab specific (Cl. 6.1.5)
  columnLocation: ColumnLocationType;
  colWidthXmm: number; // cx (mm)
  colWidthYmm: number; // cy (mm)
  hasDropPanel: boolean;
  dropSizeXmm: number; // Drop panel plan width along X (mm)
  dropSizeYmm: number; // Drop panel plan width along Y (mm)
  dropExtraDepthMm: number; // Extra depth below slab soffit (mm), h_drop = h + dropExtraDepthMm
  hasColumnHead: boolean;
  columnHeadDiaMm: number; // Equivalent circular/flared head diameter lh (mm)
  useExactMomentTransfer: boolean; // true -> Eq. 6.40/6.41 using Mt; false -> simplified 1.15/1.40/1.25
  mtTransferKNm: number; // Unbalanced moment Mt transferred to column (kNm)
  applyFlatSlab09Factor: boolean; // HK practice 0.9 deflection factor when no drop >= l/3

  // Slab Opening near column (Cl. 6.1.5.7(g) Fig. 6.14) — applies to Flat Slab & Waffle Solid Head
  hasOpening: boolean;
  /** Transfer-plate guard only: one rectangle is supported; any other declared count is NOT_ASSESSED.
   * Omission retains the existing one-entered-rectangle model, never proves single-hole exception eligibility. */
  openingCount?: number;
  openingOffsetXmm: number; // Centre offset from column centre along X (mm)
  openingOffsetYmm: number; // Centre offset from column centre along Y (mm)
  openingWidthXmm: number;  // Opening width along X (mm)
  openingWidthYmm: number;  // Opening width along Y (mm)

  // Waffle / Ribbed Slab specific (Cl. 6.1.4)
  waffleDirection: WaffleDirectionType;
  toppingMm: number;     // hf (mm)
  ribWidthMm: number;    // bw (mm)
  ribSpacingMm: number;  // sr (mm) centre-to-centre
  solidHeadSizeMm: number; // Square solid concrete head around column (mm)

  // Materials & Reinforcement (HKCP-2020 / CS2:2012)
  fcu: ConcreteGrade;
  mainSteelGrade: SteelGrade;
  linkSteelGrade: SteelGrade;
  barDiaX: HkBarDia;       // Primary X bar diameter (mm)
  barSpacingXmm: number;   // Primary X bar spacing (mm) — or per rib bar count for waffle
  barDiaY: HkBarDia;       // Secondary / Y bar diameter (mm)
  barSpacingYmm: number;   // Secondary / Y bar spacing (mm)
  topBarDia: HkBarDia;     // Hogging / Column strip top bar diameter (mm)
  topBarSpacingMm: number; // Top bar spacing (mm)
  /** Optional Y-direction top bar diameter (mm); omitted defaults to topBarDia (reported explicitly). */
  topBarDiaY?: HkBarDia;
  /** Optional Y-direction top bar spacing (mm); omitted defaults to topBarSpacingMm (reported explicitly). */
  topBarSpacingYmm?: number;
  /** Explicit top bar diameter outside drop panel (X-direction, mm); mandatory when hasDropPanel && dropExtraDepthMm > 0. */
  dropEdgeTopBarDia?: HkBarDia;
  /** Explicit top bar spacing outside drop panel (X-direction, mm); mandatory when hasDropPanel && dropExtraDepthMm > 0. */
  dropEdgeTopBarSpacingMm?: number;
  /** Optional Y-direction top bar diameter outside drop panel (mm); omitted defaults to dropEdgeTopBarDia. */
  dropEdgeTopBarDiaY?: HkBarDia;
  /** Optional Y-direction top bar spacing outside drop panel (mm); omitted defaults to dropEdgeTopBarSpacingMm. */
  dropEdgeTopBarSpacingYmm?: number;
  waffleBarsPerRib: number; // Number of bottom tension bars per rib (1..4)
  /** Optional explicit top tension bars per rib at solid-head hogging edge; omitted derives from topBarDia/topBarSpacingMm over sr. */
  waffleTopBarsPerRib?: number;
  punchLinkDia: HkBarDia;  // Punching shear link diameter (mm)

  // Loading (HK CoP DIL 2011)
  includeSelfWeight: boolean;
  gkFinishesKPa: number;   // Finishes, screed, ceiling, MEP & partitions (kN/m2)
  qkImposedKPa: number;    // Imposed live load (kN/m2)

  /** User confirmation only; solver does not model curtailment / anchorage geometry. */
  slabShearAnchorageConfirmed?: boolean;

  // Transfer Slab / Transfer Plate specific (HK BD CoP 2013 Cl. 5.5, Cl. 6.1.5.7, Apr 2024 Cl. 6.9)
  transferUpperLoadGkKN?: number;       // Upper discontinued tower column/wall permanent load Gk (kN)
  transferUpperLoadQkKN?: number;       // Upper discontinued tower column/wall imposed load Qk (kN)
  transferUpperColXmm?: number;         // Upper transferred column width X (mm)
  transferUpperColYmm?: number;         // Upper transferred column depth Y (mm)
  transferEccXmm?: number;              // Upper column offset from panel centre along X (mm)
  transferEccYmm?: number;              // Upper column offset from panel centre along Y (mm)
  transferStrutOffsetMm?: number;       // Clear horizontal transfer offset a_h to supporting column (mm)
  transferBarLayers?: number;           // Number of heavy main bar layers top & bottom (1..5)
  transferStoreyHeightBelowM?: number;  // Storey height Hs below transfer plate for Cl. 5.5(g) Hs/700

  // Serviceability Crack Limit
  crackLimitMm: 0.3 | 0.2 | 0.1;
}

export interface SolidSlabEdgeShearCheck {
  edgeId: 'tw_x_cont' | 'tw_x_disc' | 'tw_y_cont' | 'tw_y_disc';
  label: string;
  labelEn: string;
  direction: 'X' | 'Y';
  tensionFace: 'top' | 'bottom';
  stripId: string;
  betaV: number;
  shearKNPerM: number;
  dMm: number;
  AsEffectiveMm2PerM: number;
  barLabel: string;
  vMPa: number;
  rhoRawPct: number;
  rhoPct: number;
  depthRaw: number;
  depthFloor: number;
  depthFactor: number;
  fcuShear: number;
  strengthFactor: number;
  vcMPa: number;
  vcWithMinimumLinksMPa: number;
  vrMPa: number;
  linkDesignAsvPerS: number;
  utilRatio: number;
  regime: 'NO_LINKS' | 'MINIMUM_LINKS_REQUIRED' | 'DESIGNED_LINKS_REQUIRED' | 'CRUSHING';
  status: 'PASS' | 'WARN' | 'FAIL';
  boundaryReview: boolean;
}

export interface SlabStripDesign {
  id: string;
  label: string;
  labelEn: string;
  momentKNmPerM: number; // Design moment per m width (or per rib for waffle)
  widthMm: number;       // 1000 mm for solid/flat, or ribSpacing/ribWidth for waffle
  dEffMm: number;
  K: number;
  Kprime: number;
  zMm: number;
  xMm: number;
  AsReqMm2PerM: number;
  AsMinMm2PerM: number;
  AsProvMm2PerM: number;
  barLabel: string;
  utilRatio: number;     // AsReq / AsProv (or M / Mu)
  status: 'PASS' | 'WARN' | 'FAIL';
}

export interface PunchingPerimeterRing {
  ringIndex: number;       // 0 = u0 column face, 1 = u1 (1.5d), 2 = u2 (2.25d), ...
  distanceOverD: number;   // 0, 1.5, 2.25, 3.0, ...
  distanceMm: number;      // a_v from column face (mm)
  rectWidthXmm: number;    // Outer rectangular perimeter width X (mm)
  rectWidthYmm: number;    // Outer rectangular perimeter width Y (mm)
  uGrossMm: number;        // Gross perimeter before opening deduction (mm)
  uOpeningDeductMm: number;// Fig. 6.14 opening deduction (mm)
  uEffMm: number;          // Effective perimeter u (mm)
  vMPa: number;            // Design shear stress v = Veff / (u * d)
  vcMPa: number;           // Concrete shear resistance vc (MPa)
  vOverVc: number;         // v / vc
  regime: 'SAFE_NO_LINKS' | 'EQ_6_44' | 'EQ_6_45' | 'OVER_2VC' | 'CRUSHING_FACE';
  sumAsvReqMm2: number;    // Required sum(Asv * sin(alpha)) on this perimeter (mm2)
  numLegsSuggested: number;// Suggested number of punchLinkDia legs around perimeter
  status: 'PASS' | 'WARN' | 'FAIL';
  boundaryReview?: boolean;
}

export interface PunchingCheckResult {
  applicable: boolean;
  location: ColumnLocationType;
  dEffMm: number;          // Effective depth at column / drop panel (mm)
  hAtColMm: number;        // Total thickness at column (including drop if present)
  cxEffMm: number;         // Effective loaded width X (incl. column head if present)
  cyEffMm: number;         // Effective loaded width Y
  Vt_kN: number;           // Tributary ultimate shear force Vt (kN)
  Mt_kNm: number;          // Transferred moment Mt (kNm)
  betaMomentFactor: number;// Veff / Vt amplification factor (Eq. 6.40 / 6.41 / simplified)
  Veff_kN: number;         // Effective punching shear Veff (kN)
  vMaxFaceMPa: number;     // Eq. 6.42 column face shear stress v_max
  vMaxLimitMPa: number;    // min(0.8*sqrt(fcu), 7.0)
  vcMPa: number;           // Table 6.3 concrete shear strength (fcu <= 40 MPa)
  vrMPa: number;           // HKCP-2020 Table 6.2 Note 2 scaled minimum link stress
  openingWithin6d: boolean;
  openingIgnoredSmall: boolean;
  openingAngleDeg: number; // Subtended radial shadow angle (deg)
  perimeters: PunchingPerimeterRing[];
  linksRequired: boolean;
  thicknessUnder200Block: boolean; // True if h <= 200mm and v1 > vc (forbidden by Cl. 6.1.5.7(e))
  over2VcFailure: boolean;         // True if v1 > 2.0 * vc
  totalAsvReqMm2: number;
  outermostSafeDistMm: number;
  dTopColXMm?: number;
  dTopColYMm?: number;
  AsTopAvgPerM?: number;
  topSteelYSameAsX?: boolean;
  anchorageConfirmed?: boolean;
  installedLinksVerified?: boolean;
  boundaryReview?: boolean;
  multiOpeningUnsupported?: boolean;
  wafflePunchingCutsIntoRibs?: boolean;
  outerPerimetersExhausted?: boolean;
  dropEdgeCheck?: {
    uDropMm: number;
    uDropGrossMm?: number;
    uDropOpeningDeductMm?: number;
    dSlabMm: number;
    AsDropEdgeAvgPerM?: number;
    vDropMPa: number;
    vcSlabMPa: number;
    status: 'PASS' | 'WARN' | 'FAIL';
  };
  status: 'PASS' | 'WARN' | 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
}

export interface WaffleCheckResult {
  applicable: boolean;
  direction: WaffleDirectionType;
  clearRibGapMm: number;
  ribDepthBelowFlangeMm: number;
  maxRibDepthMm: number;    // 4 * bw (Cl. 6.1.4.1(c))
  minToppingMm: number;     // Table 6.9: max(50, clearGap / 10)
  ribSpacingOk: boolean;    // <= 1500 mm
  ribDepthOk: boolean;      // <= 4 * bw
  toppingOk: boolean;       // >= minToppingMm
  neutralAxisInFlange: boolean;
  ribShearKN: number;       // Shear per rib at edge of solid head / support
  ribShearStressMPa: number;// Eq. 6.36: v = V / (bv * d)
  ribVcMPa: number;
  ribShearStatus: 'PASS' | 'WARN' | 'FAIL';
  ribTensionFace?: 'top';
  ribDEffMm?: number;
  ribTopSteelSource?: 'explicit-per-rib' | 'from-top-bar-spacing';
  AsRibTopMm2?: number;
  ribVcWithLinksMPa?: number;
  vrMPa?: number;
  ribShearRegime?: 'NO_LINKS' | 'MINIMUM_LINKS_REQUIRED' | 'DESIGNED_LINKS_REQUIRED' | 'CRUSHING';
  ribBoundaryReview?: boolean;
  ribAnchorageConfirmed?: boolean;
  ribLinkDesignAsvPerS?: number;
  minSolidHeadForU1Mm?: number;
  punchingCutsIntoRibs?: boolean;
  toppingMeshMinMm2PerM: number; // Cl. 6.1.4.5(b): 0.12% of topping each way
  bwOverB: number;
}

export interface SlabDeflectionResult {
  governingSpanM: number;
  governingSpanLabel: string;
  dEffMm: number;
  actualSpanOverD: number;
  basicRatioTable73: number;
  longSpanFactor: number;     // 10/L if L > 10m else 1.0 (Cl. 7.3.4.3)
  flatSlabDropFactor: number; // 0.9 if flat slab without drop >= l/3 & enabled
  tensionModTable74: number;
  compModTable75: number;
  serviceStressFsMPa: number;
  allowableSpanOverD: number;
  utilRatio: number;          // actual / allowable
  estDeflectionMm: number;    // Estimated elastic/long-term reference deflection
  limitL250Mm: number;
  status: 'PASS' | 'WARN' | 'FAIL';
}

export interface SlabCrackResult {
  maxAllowSpacingMainMm: number; // Cl. 9.3.1.1(b): min(3h, 400)
  maxAllowSpacingSecMm: number;  // Cl. 9.3.1.1(b): min(3.5h, 450)
  actualSpacingMainMm: number;
  actualSpacingSecMm: number;
  dtsSpacingOk: boolean;
  // Direct calculation Eq. 7.1 & 7.2
  acrMm: number;
  xCrackedMm: number;
  eps1: number;
  epsM: number;
  wkMm: number;
  wkLimitMm: number;
  directCrackOk: boolean;
  spacingCurve: { spacingMm: number; wkMm: number }[];
  status: 'PASS' | 'WARN' | 'FAIL';
}

export interface SlabSectionStation {
  posM: number;
  M_kNmPerM: number; // + sagging, - hogging
  V_kNPerM: number;
  deltaMm: number;
}

export interface TwoWaySummary {
  ratioLyOverLx: number;
  betaSxNeg: number;
  betaSxPos: number;
  betaSyNeg: number;
  betaSyPos: number;
  betaVxCont: number;
  betaVxDisc: number;
  betaVyCont: number;
  betaVyDisc: number;
  cornerTorsionAsMm2PerM: number;
  beamLoadShortEdgeKNPerM: number;
  beamLoadLongEdgeKNPerM: number;
}

export interface FlatSlabStripSummary {
  colStripWidthXmm: number;
  midStripWidthXmm: number;
  colStripWidthYmm: number;
  midStripWidthYmm: number;
  negColPct: number;
  negMidPct: number;
  posColPct: number;
  posMidPct: number;
  dropQualifiesMoment: boolean; // drop >= l/3 (Cl. 6.1.5.1(d))
  edgeMtMaxKNm?: number;        // Eq. 6.39: 0.15 * be * d^2 * fcu
  edgeBeMm?: number;
  edgeMtOk?: boolean;
}

export interface TransferPlatePunchingZone {
  zoneLabel: string;
  zoneLabelEn: string;
  colWidthXmm: number;
  colWidthYmm: number;
  dAvgMm: number;
  Vt_kN: number;
  Vcut1_kN: number;
  AinsideM2: number;
  Mt_kNm: number;
  useExactMomentTransfer: boolean;
  betaFactor: number;
  betaFace: number;
  beta15d: number;
  Veff_kN: number;
  VeffFace_kN: number;
  Veff15d_kN: number;
  u0Mm: number;
  v0FaceMPa: number;
  vMaxLimitMPa: number;
  u1GrossMm: number;
  u1OpeningDeductMm: number;
  u1Mm: number;
  v1MPa: number;
  vcMPa: number;
  vcWithLinksMPa: number;
  v1OverVc: number;
  linksRequired: boolean;
  sumAsvReqMm2: number;
  overlappingLoadedFootprint: boolean;
  notAssessedReason?: string;
  notAssessedReasonEn?: string;
  status: 'PASS' | 'WARN' | 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
}

export interface TransferSlabResult {
  applicable: boolean;
  barLayers: number;
  layerPitchMm: number;
  layerPitchTopMm: number;
  dxMultiMm: number;
  dyMultiMm: number;
  dAvgMm: number;
  dBotAvgMm: number;
  dxTopMultiMm: number;
  dyTopMultiMm: number;
  dTopAvgMm: number;
  // Gravity & Transferred Loads
  plateSelfWeightKPa: number;
  wUlsKPa: number;
  N_up_Gk_kN: number;
  N_up_Qk_kN: number;
  N_up_ULS_kN: number;
  V_lower_ULS_kN: number;
  // Flexural Moment Decomposition
  M0x_udl_kNm: number;
  M0x_col_kNm: number;
  M0y_udl_kNm: number;
  M0y_col_kNm: number;
  alphaLoadShareX: number;
  alphaLoadShareY: number;
  // Dual Punching Shear (Upper Transferred Column DOWN & Lower Supporting Column UP)
  upperPunching: TransferPlatePunchingZone;
  lowerPunching: TransferPlatePunchingZone;
  governingPunchingZone: 'upper' | 'lower';
  // Cl. 6.9 3D Strut-and-Tie Model (Apr 2024 Amendment)
  ahOffsetMm: number;
  zStmMm: number;
  thetaDeg: number;
  thetaWithin25To60: boolean;
  strutForceTotalKN: number;
  strutForcePerLegKN: number;
  strutWidthMm: number;
  sigmaStrutMPa: number;
  fceStrutMPa: number;                  // Eq. 6.74: 0.32 * m * fcu
  strutUtilRatio: number;
  sigmaBearUpperMPa: number;
  sigmaBearLowerMPa: number;
  fcbBeddedMPa: number;                 // Eq. 6.79: 0.40 * m * fcu
  fceNodeCCCMPa: number;                // Eq. 6.75: 0.45 * m * fcu
  fceNodeCTTMPa: number;                // Eq. 6.77: 0.32 * m * fcu
  tieForcePerM_kN: number;
  AsTieReqMm2PerM: number;              // Eq. 6.81: T_tie / (0.87 * fy)
  AsProvBottomMm2PerM: number;
  tieUtilRatio: number;
  // Cl. 6.9.3.5 Orthogonal Minimum Steel & Cl. 7.2.4 Mass Concrete Thermal Cracking
  rhoProvidedBothFacesPct: number;
  rhoStmMinPct: number;                 // 0.25% (Cl. 6.9.3.5)
  stmMinSteelOk: boolean;
  rhoEachFaceMinPct: number;
  rhoBotProvidedPct: number;
  rhoTopProvidedPct: number;
  eachFaceMinSteelOk: boolean;
  openingWithin6d: boolean;
  openingIgnoredSmall: boolean;
  openingDeductMm: number;
  overlappingFootprints: boolean;
  isMassConcrete: boolean;              // h >= 1000 mm -> Cl. 7.2.4 early thermal cracking advisory
  lateralDriftLimitMm: number;          // Hs / 700 per Cl. 5.5(g)
  localCheckStatus: 'PASS' | 'WARN' | 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
  globalVerdict: 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
  unassessedItems: string[];
  unassessedItemsEn: string[];
  status: 'PASS' | 'WARN' | 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
}

/** Area loading and dimensional conversion; not a whole-panel or per-rib action. */
export interface SlabLoadState {
  selfWeightKPa: number;
  gkTotalKPa: number;
  qkKPa: number;
  nUlsKPa: number;
  nSlsKPa: number;
  stripLineLoadKNPerM: number;
  /** Only for one-way, simply supported, full-span UDL. */
  simpleStripMomentKNm?: number;
}

export interface SlabLoadWorkings {
  unitWeightKNPerM3: number;
  gammaG: number;
  gammaQ: number;
  analyticalStripWidthM: number;
  equivalentThicknessM: number;
  geometry: {
    overallDepthMm: number;
    toppingMm: number;
    ribDepthMm: number;
    ribSpacingMm: number;
    ribWidthMm: number;
    ribVolumeFraction: number;
  };
  current: SlabLoadState;
  selfWeightOn: SlabLoadState;
  selfWeightOff: SlabLoadState;
}

export interface SlabAnalysisResult extends TraceableResultLike {
  slabType: SlabType;
  /** Held modes expose numbers only for incident diagnosis, not engineering use.
   * Input-mode product gates must not depend on this optional runtime field.
   */
  shearRelianceHold?: {
    incidentId: 'D2-SLAB-01';
    status: 'NOT_ASSESSED';
    diagnosticOnly: true;
    engineeringReliancePermitted: false;
  };
  // Loading summary
  loadWorkings: SlabLoadWorkings;
  selfWeightKPa: number;
  gkTotalKPa: number;
  qkKPa: number;
  nUlsKPa: number; // 1.4 Gk + 1.6 Qk
  nSlsKPa: number; // 1.0 Gk + 1.0 Qk
  // Key section values
  dxMm: number;
  dyMm: number;
  alphaMin: number; // HKCP-2020 Table 9.1 Note 2: max(40*fcu^(2/3)/fy, 1.0)
  rhoMinPct: number;
  // Governing flexural & shear outputs
  strips: SlabStripDesign[];
  governingStrip: SlabStripDesign;
  maxMomentKNmPerM: number;
  maxShearKNPerM: number;
  slabShearStressMPa: number;
  slabVcMPa: number;
  slabVmaxMPa: number;
  slabShearStatus: 'PASS' | 'WARN' | 'FAIL';
  /** Audited one-way and two-way solid slab linear shear; other slab types retain explicit hold. */
  solidSlabShear?: {
    stripId: string;
    governingEdgeId?: SolidSlabEdgeShearCheck['edgeId'];
    governingDirection?: 'X' | 'Y';
    tensionFace?: 'top' | 'bottom';
    topSteelYSameAsX?: boolean;
    edges?: SolidSlabEdgeShearCheck[];
    dMm: number;
    AsEffectiveMm2PerM: number;
    anchorageConfirmed: boolean;
    rhoRawPct: number;
    rhoPct: number;
    depthRaw: number;
    depthFloor: number;
    depthFactor: number;
    fcuShear: number;
    strengthFactor: number;
    vcMPa: number;
    /** Hypothetical capacity with qualifying minimum links, not credited to actual slab. */
    vcWithMinimumLinksMPa: number;
    vrMPa: number;
    linkDesignAsvPerS: number;
    regime: 'NO_LINKS' | 'MINIMUM_LINKS_REQUIRED' | 'DESIGNED_LINKS_REQUIRED' | 'CRUSHING';
    boundaryReview: boolean;
  };
  // Specialized modules
  twoWay?: TwoWaySummary;
  flatSlab?: FlatSlabStripSummary;
  transferSlab?: TransferSlabResult;
  punching: PunchingCheckResult;
  waffle: WaffleCheckResult;
  deflection: SlabDeflectionResult;
  cracking: SlabCrackResult;
  // Station curves for X and Y interactive BMD/SFD
  stationsX: SlabSectionStation[];
  stationsY: SlabSectionStation[];
  // Summary KPI labels
  mainRebarLabelX: string;
  mainRebarLabelY: string;
  topRebarLabel: string;
}

export interface SlabPreset {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  inputs: SlabInputs;
}
