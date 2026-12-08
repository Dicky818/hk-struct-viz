import type { ProjectEvaluationResult, ProjectModelState } from './projectTransferSolver';

export interface MultiStoreyWindOptions {
  storeys: number; // 1..10
  storeyHeightM: number; // e.g., 3.2 m
  applyDilTable312Reduction: boolean; // CoP DIL 2011 (2021 Ed.) Cl. 3.7 Table 3.12
  enableWind2019: boolean;
  windDirection: 'X' | 'Y'; // X: wind along Lx hitting breadth Ly; Y: wind along Ly hitting breadth Lx
  forceCoeffCf: number; // CoP Wind 2019 Section 4.2 (typically 1.1–1.3)
  sizeDynamicSqz: number; // CoP Wind 2019 Section 5.2 (typically 0.85–1.05)
  topographyFactorSt: number; // Cl. 3.4 (>= 1.0)
  directionalityFactorSd: number; // Cl. 3.2 (0.85–1.0)
}

export const DEFAULT_MULTI_STOREY_WIND: MultiStoreyWindOptions = {
  storeys: 1,
  storeyHeightM: 3.2,
  applyDilTable312Reduction: true,
  enableWind2019: false,
  windDirection: 'X',
  forceCoeffCf: 1.15,
  sizeDynamicSqz: 1.0,
  topographyFactorSt: 1.0,
  directionalityFactorSd: 1.0,
};

/**
 * HK BD CoP on Wind Effects in Hong Kong 2019 (Table 3.1)
 * Reference wind pressure Q_z (kPa) vs effective height z (m).
 */
const WIND_2019_TABLE_3_1: ReadonlyArray<readonly [number, number]> = [
  [5, 1.82],
  [10, 2.01],
  [20, 2.23],
  [30, 2.37],
  [50, 2.57],
  [75, 2.74],
  [100, 2.86],
  [150, 3.05],
  [200, 3.19],
];

export function interpolateWind2019Qz(zM: number): number {
  if (zM <= WIND_2019_TABLE_3_1[0][0]) return WIND_2019_TABLE_3_1[0][1];
  const last = WIND_2019_TABLE_3_1[WIND_2019_TABLE_3_1.length - 1];
  if (zM >= last[0]) return last[1];
  for (let i = 0; i < WIND_2019_TABLE_3_1.length - 1; i++) {
    const [z0, q0] = WIND_2019_TABLE_3_1[i];
    const [z1, q1] = WIND_2019_TABLE_3_1[i + 1];
    if (zM >= z0 && zM <= z1) {
      return q0 + ((q1 - q0) * (zM - z0)) / (z1 - z0);
    }
  }
  return last[1];
}

/**
 * HK BD CoP Dead and Imposed Loads 2011 (2021 Ed.) Cl. 3.7 Table 3.12:
 * Reduction of total distributed imposed floor loads on columns/walls by number of storeys carried.
 */
export function dilTable312ReductionPct(storeysCarried: number): number {
  const n = Math.max(1, Math.floor(storeysCarried));
  if (n <= 1) return 0;
  if (n === 2) return 10;
  if (n === 3) return 20;
  if (n === 4) return 30;
  if (n <= 10) return 40;
  return 50;
}

export interface StoreyWindRow {
  storey: number;
  zTopM: number;
  zMidM: number;
  qzBaseKPa: number;
  qzEffKPa: number;
  wzKNPerM: number;
  storeyForceKN: number;
  cumulativeShearKN: number;
  cumulativeOverturningKNm: number;
}

export interface MultiStoreyColumnDemand {
  columnId: string;
  storeys: number;
  gkTotalKN: number;
  qkUnreducedKN: number;
  dilReductionPct: number;
  qkReducedKN: number;
  // Simultaneous Gravity & Wind Base Actions on Ground-Floor Column / Footing
  nSlsGravityKN: number;       // 1.0 Gk + 1.0 Qk_red
  nUlsGravityKN: number;       // 1.4 Gk + 1.6 Qk_red
  windAxialCoupleKN: number;   // +/- M_ot / (2 * leverArm) per leeward/windward column
  windBaseShearKN: number;     // Portal-frame share of base shear (incl. Cl. 2.2.2 ±0.05B torsion)
  windBaseMomentKNm: number;   // Portal-frame column base moment V_col * (h_storey / 2)
  nUlsWindMaxKN: number;       // 1.4 Gk + 1.4 Wk (leeward compression)
  nUlsWindMinKN: number;       // 1.0 Gk - 1.4 Wk (windward min compression / uplift check)
  nUlsCombinedKN: number;      // 1.2 Gk + 1.2 Qk_red + 1.2 Wk
  mxSlsWindKNm: number;        // Unfactored wind moment on footing
  mxUlsWindKNm: number;        // Factored 1.4 * wind moment
  hxSlsWindKN: number;         // Unfactored wind shear on footing
  hxUlsWindKN: number;         // Factored 1.4 * wind shear
}

export interface MultiStoreyWindResult {
  storeys: number;
  totalHeightM: number;
  breadthM: number;
  leverArmM: number;
  dilReductionPct: number;
  torsionalEccentricityM: number; // Cl. 2.2.2: ±0.05 B
  torsionalAmplificationFactor: number;
  storeyRows: StoreyWindRow[];
  totalBaseShearKN: number;
  totalOverturningMomentKNm: number;
  columns: Record<string, MultiStoreyColumnDemand>;
}

export function evaluateMultiStoreyWind(
  model: ProjectModelState,
  baseEval: ProjectEvaluationResult,
  options: MultiStoreyWindOptions = DEFAULT_MULTI_STOREY_WIND
): MultiStoreyWindResult {
  const storeys = Math.max(1, Math.min(10, Math.round(options.storeys)));
  const hSt = Math.max(2.4, Math.min(6.0, options.storeyHeightM));
  const totalHeightM = storeys * hSt;

  const slab = model.slabs[0];
  const lx = slab?.spanShortM ?? 4.0;
  const ly = slab?.lengthLongM ?? 6.0;
  // Wind along X hits breadth B = Ly, overturns about lever arm Lx; along Y hits B = Lx, lever arm Ly
  const breadthM = options.windDirection === 'X' ? ly : lx;
  const leverArmM = options.windDirection === 'X' ? lx : ly;
  const torsionalEccentricityM = 0.05 * breadthM; // CoP Wind 2019 Cl. 2.2.2
  // Torsional shear magnification on extreme frame line: 1 + 6*e/B (2 parallel frames -> 1 + 2*e/B = 1.10)
  const torsionalAmplificationFactor = 1 + (2 * torsionalEccentricityM) / Math.max(0.1, breadthM);

  const storeyRows: StoreyWindRow[] = [];
  if (options.enableWind2019) {
    const forces: { storey: number; zTopM: number; zMidM: number; qzBase: number; qzEff: number; wz: number; fi: number }[] = [];
    for (let s = 1; s <= storeys; s++) {
      const zTopM = s * hSt;
      const zMidM = (s - 0.5) * hSt;
      const qzBase = interpolateWind2019Qz(zMidM);
      const qzEff = qzBase * options.topographyFactorSt * options.directionalityFactorSd;
      // CoP Wind 2019 Cl. 2.2.1 Eq. 2-1: W_z = Q_z * C_f * S_(q,z) * B
      const wz = qzEff * options.forceCoeffCf * options.sizeDynamicSqz * breadthM;
      const fi = wz * hSt;
      forces.push({ storey: s, zTopM, zMidM, qzBase, qzEff, wz, fi });
    }
    for (let idx = 0; idx < forces.length; idx++) {
      const row = forces[idx];
      let cumV = 0;
      let cumM = 0;
      const zBaseOfStorey = (row.storey - 1) * hSt;
      for (let j = idx; j < forces.length; j++) {
        cumV += forces[j].fi;
        cumM += forces[j].fi * (forces[j].zMidM - zBaseOfStorey);
      }
      storeyRows.push({
        storey: row.storey,
        zTopM: row.zTopM,
        zMidM: row.zMidM,
        qzBaseKPa: row.qzBase,
        qzEffKPa: row.qzEff,
        wzKNPerM: row.wz,
        storeyForceKN: row.fi,
        cumulativeShearKN: cumV,
        cumulativeOverturningKNm: cumM,
      });
    }
  }

  const totalBaseShearKN = storeyRows.length > 0 ? storeyRows[0].cumulativeShearKN : 0;
  const totalOverturningMomentKNm = storeyRows.length > 0 ? storeyRows[0].cumulativeOverturningKNm : 0;
  const dilReductionPct = options.applyDilTable312Reduction ? dilTable312ReductionPct(storeys) : 0;
  const qkMultiplier = 1 - dilReductionPct / 100;

  const colCount = Math.max(1, model.columns.length);
  // Portal-frame share per column (with Cl. 2.2.2 torsional factor on critical frame line)
  const windBaseShearPerCol = options.enableWind2019 ? (totalBaseShearKN / colCount) * torsionalAmplificationFactor : 0;
  // Portal assumption: inflection at mid-height of ground storey -> M_col,base = V_col * (h_st / 2)
  const windBaseMomentPerCol = windBaseShearPerCol * (hSt / 2);
  // Global overturning axial couple across 2 parallel frame lines (2 columns per windward/leeward row)
  const windAxialCouplePerCol = options.enableWind2019
    ? (totalOverturningMomentKNm / Math.max(0.5, leverArmM)) / Math.max(1, colCount / 2)
    : 0;

  const columns: Record<string, MultiStoreyColumnDemand> = {};
  for (const col of model.columns) {
    const sum = baseEval.columnSummaries[col.id];
    const singleGk = (sum?.transferredGkKN ?? 0) + (sum?.localExtraSelfWeightGkKN ?? 0) + (sum?.localExtraGkKN ?? 0);
    const singleQk = (sum?.transferredQkKN ?? 0) + (sum?.localExtraQkKN ?? 0);

    const gkTotalKN = singleGk * storeys;
    const qkUnreducedKN = singleQk * storeys;
    const qkReducedKN = qkUnreducedKN * qkMultiplier;

    const nSlsGravityKN = gkTotalKN + qkReducedKN;
    const nUlsGravityKN = 1.4 * gkTotalKN + 1.6 * qkReducedKN;
    const nUlsWindMaxKN = 1.4 * gkTotalKN + 1.4 * windAxialCouplePerCol;
    const nUlsWindMinKN = 1.0 * gkTotalKN - 1.4 * windAxialCouplePerCol;
    const nUlsCombinedKN = 1.2 * gkTotalKN + 1.2 * qkReducedKN + 1.2 * windAxialCouplePerCol;

    columns[col.id] = {
      columnId: col.id,
      storeys,
      gkTotalKN,
      qkUnreducedKN,
      dilReductionPct,
      qkReducedKN,
      nSlsGravityKN,
      nUlsGravityKN,
      windAxialCoupleKN: windAxialCouplePerCol,
      windBaseShearKN: windBaseShearPerCol,
      windBaseMomentKNm: windBaseMomentPerCol,
      nUlsWindMaxKN,
      nUlsWindMinKN,
      nUlsCombinedKN,
      mxSlsWindKNm: windBaseMomentPerCol,
      mxUlsWindKNm: 1.4 * windBaseMomentPerCol,
      hxSlsWindKN: windBaseShearPerCol,
      hxUlsWindKN: 1.4 * windBaseShearPerCol,
    };
  }

  return {
    storeys,
    totalHeightM,
    breadthM,
    leverArmM,
    dilReductionPct,
    torsionalEccentricityM,
    torsionalAmplificationFactor,
    storeyRows,
    totalBaseShearKN,
    totalOverturningMomentKNm,
    columns,
  };
}
