import fs from 'node:fs';
import { analyzeBeam, HK_BEAM_PRESETS } from '../src/engine/beamSolver';
import { analyzeColumn, HK_COLUMN_PRESETS } from '../src/engine/columnSolver';
import { analyzeSlab } from '../src/engine/slabSolver';
import { HK_SLAB_PRESETS } from '../src/store/useSlabStore';
import { analyzeWall, wallStation, DEFAULT_WALL } from '../src/engine/wallSolver';
import { analyzeWallBars, DEFAULT_WALL_BARS } from '../src/engine/wallDetailing';
import { analyzeStair, stairStation, DEFAULT_STAIR } from '../src/engine/stairSolver';
import type { BeamInputs, ColumnInputs, SlabInputs } from '../src/types/structural';

const r2 = (n: number | null | undefined) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(2)) : null);
const r3 = (n: number | null | undefined) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(3)) : null);

// ======================== PART 1: BEAM (5 EXAMPLES) ========================
const b1In: BeamInputs = structuredClone(HK_BEAM_PRESETS.residential.inputs);
const b2In: BeamInputs = structuredClone(HK_BEAM_PRESETS.officeContinuous.inputs);
const b3In: BeamInputs = structuredClone(HK_BEAM_PRESETS.cantileverBalcony.inputs);
const b4In: BeamInputs = {
  ...structuredClone(HK_BEAM_PRESETS.transferC80.inputs),
  depthMm: 650,
  widthMm: 350,
};
const b5In: BeamInputs = {
  ...structuredClone(HK_BEAM_PRESETS.residential.inputs),
  supportType: 'simply_supported',
  leftSupport: 'pinned',
  rightSupport: 'pinned',
  spanM: 5.0,
  widthMm: 300,
  depthMm: 750,
  coverMm: 35,
  concreteGrade: 40,
  mainSteelGrade: '500B',
  linkSteelGrade: '500B',
  mainBarDia: 32,
  linkDia: 10,
  includeSelfWeight: true,
  udlGk: 18,
  udlQk: 12,
  tdlGkPeak: 0,
  tdlQkPeak: 0,
  pointLoadGk: 180,
  pointLoadQk: 120,
  pointLoadPosRatio: 0.3,
  loadCases: [
    {
      id: 'LC1',
      name: '1.4G+1.6Q (Heavy Point @ 1.50m)',
      gammaG: 1.4,
      gammaQ: 1.6,
      udlGk: 18,
      udlQk: 12,
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 180,
      pointLoadQk: 120,
      pointLoadPosRatio: 0.3,
      axialForceKN: 0,
    },
  ],
  activeLoadCaseId: 'LC1',
};

const beamExamples = [
  { id: 'B1', title: '住宅標準矩形簡支梁 · Residential Simply-Supported Rect. Beam', inputs: b1In },
  { id: 'B2', title: '商廈不等跨 3 跨連續 T 形梁 · 3-Span Unequal Continuous T-Beam', inputs: b2In },
  { id: 'B3', title: '外挑露台懸臂 L 形邊梁 · Cantilever Balcony L-Beam (Fixed–Free)', inputs: b3In },
  { id: 'B4', title: '高強 C80 固端重載雙筋梁 · C80 Fixed–Fixed Doubly-Reinforced Beam', inputs: b4In },
  { id: 'B5', title: '近支座重集中荷載抗剪控制梁 · Heavy Point-Load Shear-Critical Beam', inputs: b5In },
].map(({ id, title, inputs }) => {
  const res = analyzeBeam(inputs);
  return {
    id,
    title,
    keyInputs: {
      sectionType: inputs.sectionType,
      supportType: inputs.supportType,
      leftSupport: inputs.leftSupport,
      rightSupport: inputs.rightSupport,
      spans: inputs.supportType === 'continuous' ? inputs.spanLengths : [inputs.spanM],
      bw: inputs.widthMm,
      h: inputs.depthMm,
      bf: inputs.flangeWidthMm,
      hf: inputs.flangeThicknessMm,
      fcu: inputs.concreteGrade,
      cover: inputs.coverMm,
      mainBarDia: inputs.mainBarDia,
      linkDia: inputs.linkDia,
      loadCases: inputs.loadCases.length,
    },
    outputs: {
      overallStatus: res.overallStatus,
      d_mm: r2(res.d_mm),
      bEff_mm: r2(res.effectiveFlangeWidthMm),
      selfWeight_kNm: r2(res.selfWeight_kNm),
      wd_kNm: r2(res.wd_kNm),
      maxSag_kNm: r2(res.maxSagging_kNm),
      maxHog_kNm: r2(res.maxHogging_kNm),
      govM_kNm: r2(res.governingMoment_kNm),
      maxV_kN: r2(res.maxShear_kN),
      Vcrit_kN: r2(res.shear.V_crit_kN),
      K: r3(res.flexure.K),
      K_prime: r3(res.flexure.K_prime),
      alpha_z: r2(res.flexure.alpha_z),
      mode: res.flexure.mode,
      As_req_mm2: r2(res.flexure.As_req_mm2),
      As_prov_mm2: r2(res.flexure.As_prov_mm2),
      As_prime_req: r2(res.flexure.As_prime_req_mm2),
      mainBarLabel: res.flexure.mainBarLabel,
      compBarLabel: res.flexure.compBarLabel,
      Mu_cap_kNm: r2(res.flexure.Mu_cap_kNm),
      v_MPa: r3(res.shear.v_MPa),
      vc_MPa: r3(res.shear.vc_MPa),
      v_max_MPa: r3(res.shear.v_max_MPa),
      linkLabel: res.shear.linkLabel,
      shearStatus: res.shear.status,
      deflActual: r2(res.deflection.actualRatio),
      deflAllow: r2(res.deflection.allowableRatio),
      deflPass: res.deflection.pass,
    },
  };
});

// ======================== PART 2: COLUMN (5 EXAMPLES) ========================
const c1In: ColumnInputs = structuredClone(HK_COLUMN_PRESETS.residential_rect.inputs);
const c2In: ColumnInputs = {
  ...structuredClone(HK_COLUMN_PRESETS.slender_lobby.inputs),
  clearHeightM: 7.5,
};
const c3In: ColumnInputs = structuredClone(HK_COLUMN_PRESETS.highrise_c80.inputs);
const c4In: ColumnInputs = structuredClone(HK_COLUMN_PRESETS.circular_pier.inputs);
const c5In: ColumnInputs = {
  ...structuredClone(HK_COLUMN_PRESETS.residential_rect.inputs),
  widthMm: 500,
  depthMm: 500,
  clearHeightM: 4.2,
  concreteGrade: 45,
  bracing: 'unbraced',
  endCondTopX: 4,
  endCondBotX: 1,
  endCondTopY: 4,
  endCondBotY: 1,
  loadCases: [
    {
      id: 'LC1',
      name: 'Cantilever Gravity + Wind',
      enabled: true,
      N_kN: 1200,
      MxTop_kNm: 0,
      MxBot_kNm: 180,
      MyTop_kNm: 0,
      MyBot_kNm: 60,
      Vx_kN: 65,
      Vy_kN: 25,
    },
  ],
  activeLoadCaseId: 'LC1',
};

const columnExamples = [
  { id: 'C1', title: '住宅標準短支撐矩形柱 · Short Braced Rect. Column (Cond. 1/1)', inputs: c1In },
  { id: 'C2', title: '大堂雙層高長細支撐柱 · Double-Height Slender Braced Column (P–Δ Madd)', inputs: c2In },
  { id: 'C3', title: '高層塔樓 C80 雙向偏壓四角加大筋柱 · High-Rise C80 Biaxial Column', inputs: c3In },
  { id: 'C4', title: '圓形螺旋箍筋柱 · Circular Ø600 Spiral Column (Eq. 6.58a/c)', inputs: c4In },
  { id: 'C5', title: '無側向支撐懸臂柱（頂 Condition 4 自由端）· Unbraced Free-End Column (β=2.2)', inputs: c5In },
].map(({ id, title, inputs }) => {
  const res = analyzeColumn(inputs);
  const g = res.governingCaseResult;
  return {
    id,
    title,
    keyInputs: {
      shape: inputs.shape,
      b: inputs.widthMm,
      h: inputs.depthMm,
      D: inputs.diameterMm,
      L0_m: inputs.clearHeightM,
      fcu: inputs.concreteGrade,
      bracing: inputs.bracing,
      endX: `${inputs.endCondTopX}/${inputs.endCondBotX}`,
      endY: `${inputs.endCondTopY}/${inputs.endCondBotY}`,
      loadCases: inputs.loadCases.length,
    },
    outputs: {
      overallStatus: res.overallStatus,
      barSummary: res.barSummaryLabel,
      rhoPct: r2(res.detailing.rhoPct),
      betaX: r2(g.betaEffX),
      betaY: r2(g.betaEffY),
      lexM: r2(g.lexM),
      leyM: r2(g.leyM),
      slenderX: r2(g.slenderRatioX),
      slenderY: r2(g.slenderRatioY),
      slenderLimit: g.slenderLimit,
      isSlender: g.isSlender,
      MaddX_kNm: r2(g.MaddX_kNm),
      MaddY_kNm: r2(g.MaddY_kNm),
      Kx: r3(g.Kx),
      govCase: g.caseId,
      N_kN: r2(g.N_kN),
      Mdx_kNm: r2(g.Mdx_kNm),
      Mdy_kNm: r2(g.Mdy_kNm),
      dcrExactPct: r2(g.dcrExact * 100),
      dcrSimpPct: r2(g.dcrSimplified * 100),
      axialRatio: r3(res.detailing.maxAxialRatio),
      lcrMm: r2(res.detailing.lcrGoverningMm),
      shearStatus: g.shear?.status ?? 'N/A',
      shearV_MPa: r3(g.shear?.v_MPa),
      shearVc_MPa: r3(g.shear?.vcEff_MPa ?? g.shear?.vc_MPa),
    },
  };
});

// ======================== PART 3: SLAB (5 EXAMPLES) ========================
const slabKeys = Object.keys(HK_SLAB_PRESETS);
const s1In: SlabInputs = {
  ...structuredClone(HK_SLAB_PRESETS.balcony_one_way.inputs),
  slabType: 'one-way',
  oneWaySupport: 'simply-supported',
  lxM: 4.0,
  lyM: 9.0,
  thicknessMm: 175,
  coverMm: 25,
  fcu: 35,
  includeSelfWeight: true,
  finishesKPa: 1.5,
  liveLoadKPa: 3.0,
  barDiaX: 12,
  barSpacingX: 150,
  barDiaY: 10,
  barSpacingY: 200,
};
const s2In: SlabInputs = {
  ...structuredClone(HK_SLAB_PRESETS.residential_two_way.inputs),
  slabType: 'two-way',
  lxM: 5.0,
  lyM: 6.0,
  thicknessMm: 175,
  coverMm: 25,
  fcu: 35,
  includeSelfWeight: true,
  finishesKPa: 1.5,
  liveLoadKPa: 2.5,
  barDiaX: 12,
  barSpacingX: 150,
  barDiaY: 10,
  barSpacingY: 175,
};
const s3In: SlabInputs = {
  ...structuredClone(HK_SLAB_PRESETS.balcony_one_way.inputs),
  slabType: 'one-way',
  oneWaySupport: 'cantilever',
  lxM: 2.0,
  lyM: 5.0,
  thicknessMm: 200,
  coverMm: 30,
  fcu: 40,
  includeSelfWeight: true,
  finishesKPa: 2.0,
  liveLoadKPa: 4.0,
  barDiaX: 16,
  barSpacingX: 150,
  barDiaY: 10,
  barSpacingY: 200,
};
const s4In: SlabInputs = structuredClone(HK_SLAB_PRESETS.commercial_flat_slab.inputs);
const s5In: SlabInputs = structuredClone(HK_SLAB_PRESETS.carpark_waffle.inputs);

const slabExamples = [
  { id: 'S1', title: '單向簡支寫字樓樓板 · One-Way Simply-Supported Slab', inputs: s1In },
  { id: 'S2', title: '雙向四邊連續住宅樓板 · Two-Way 4-Edge Restrained Slab (Table 6.6)', inputs: s2In },
  { id: 'S3', title: '外挑懸臂露台樓板 · One-Way Cantilever Balcony Slab', inputs: s3In },
  { id: 'S4', title: '無梁樓蓋連柱頭沖切與開孔 · Flat Slab + Punching Shear (Cl. 6.1.5.7)', inputs: s4In },
  { id: 'S5', title: '大跨度井字／密肋樓板 · Long-Span Waffle / Ribbed Slab', inputs: s5In },
].map(({ id, title, inputs }) => {
  const res = analyzeSlab(inputs);
  return {
    id,
    title,
    keyInputs: {
      slabType: inputs.slabType,
      oneWaySupport: inputs.oneWaySupport,
      twoWayCase: inputs.twoWayCase,
      lxM: inputs.lxM,
      lyM: inputs.lyM,
      h: inputs.thicknessMm,
      fcu: inputs.fcu,
      cover: inputs.coverMm,
      finishesKPa: inputs.finishesKPa,
      qkKPa: inputs.liveLoadKPa,
      barX: `T${inputs.barDiaX}@${inputs.barSpacingX}`,
      barY: `T${inputs.barDiaY}@${inputs.barSpacingY}`,
    },
    outputs: {
      overallStatus: res.overallStatus,
      swKPa: r2(res.selfWeightKPa),
      nUlsKPa: r2(res.nUlsKPa),
      dxMm: r2(res.dxMm),
      maxM_kNmPerM: r2(res.maxMomentKNmPerM),
      govStrip: res.governingStrip.label,
      govAsReq: r2(res.governingStrip.AsReqMm2PerM),
      govAsProv: r2(res.governingStrip.AsProvMm2PerM),
      govUtilPct: r2(res.governingStrip.utilRatio * 100),
      shearV_MPa: r3(res.slabShearStressMPa),
      shearVc_MPa: r3(res.slabVcMPa),
      shearStatus: res.slabShearStatus,
      punchApplicable: res.punching.applicable,
      punchVface_MPa: res.punching.applicable ? r3(res.punching.vMaxFaceMPa) : null,
      punchV1_MPa: res.punching.applicable ? r3(res.punching.perimeters[1]?.vMPa) : null,
      punchVc_MPa: res.punching.applicable ? r3(res.punching.vcMPa) : null,
      punchStatus: res.punching.applicable ? res.punching.status : null,
      deflActual: r2(res.deflection.actualSpanOverD),
      deflAllow: r2(res.deflection.allowableSpanOverD),
      deflStatus: res.deflection.status,
      wkMm: r3(res.cracking.wkMm),
      wkLimitMm: r2(res.cracking.wkLimitMm),
      crackStatus: res.cracking.status,
    },
  };
});

// ======================== PART 4: WALL (5 EXAMPLES) ========================
const w1In = { ...DEFAULT_WALL, heightM: 6, lengthM: 3, thicknessMm: 250, topHkN: 120, udlKNm: 20, topNkN: 800, includeSelfWeight: true, gammaG: 1.4 };
const w2In = { ...DEFAULT_WALL, heightM: 6, lengthM: 3, thicknessMm: 250, topHkN: -30, udlKNm: 10, topNkN: 600, includeSelfWeight: true, gammaG: 1.4 };
const w3In = { ...w1In, includeSelfWeight: false };
const w4In = { ...DEFAULT_WALL, heightM: 4, lengthM: 1, thicknessMm: 250, topHkN: 50, udlKNm: 10, topNkN: 400, includeSelfWeight: true, gammaG: 1.4 };
const w5In = { ...DEFAULT_WALL, heightM: 8, lengthM: 4, thicknessMm: 300, topHkN: 150, udlKNm: 25, topNkN: 1200, includeSelfWeight: true, gammaG: 1.4 };

const wallExamples = [
  { id: 'W1', title: '標準 6 m 懸臂剪力牆 — 底部控制彎矩 · Base-Governing Cantilever Wall', inputs: w1In, bars: DEFAULT_WALL_BARS, cutZ: 0 },
  { id: 'W2', title: '反向頂部力 — 內部 V=0 控制截面 · Reversing Tip Force (Interior Cut)', inputs: w2In, bars: DEFAULT_WALL_BARS, cutZ: 3 },
  { id: 'W3', title: '關閉自重對照算例 — 驗證 V/M 不變 · Self-Weight OFF Invariance', inputs: w3In, bars: DEFAULT_WALL_BARS, cutZ: 0 },
  { id: 'W4', title: '牆長厚比門檻 L/t = 4.0 — 分析阻斷但豎筋檢核保留 · Threshold Gate', inputs: w4In, bars: DEFAULT_WALL_BARS, cutZ: 0 },
  { id: 'W5', title: '高牆配筋不足與超間距局部不符 · Cl. 9.6.2 Local Detailing Fail', inputs: w5In, bars: { verticalDiaMm: 10, verticalSpacingMm: 450 }, cutZ: 0 },
].map(({ id, title, inputs, bars, cutZ }) => {
  const r = analyzeWall(inputs);
  const st = r.valid ? wallStation(inputs, cutZ) : null;
  const br = analyzeWallBars(inputs, bars);
  return {
    id,
    title,
    keyInputs: { ...inputs, bars: `T${bars.verticalDiaMm}@${bars.verticalSpacingMm} EF` },
    outputs: {
      valid: r.valid,
      ltRatio: r2(r.geometryCheck.lengthThicknessRatio),
      areaM2: r3(r.areaM2),
      weightKNm: r3(r.weightKNm),
      wdKNm: inputs.includeSelfWeight ? r3(inputs.gammaG * r.weightKNm) : 0,
      cutZ,
      cutN: st ? r3(st.nKN) : null,
      cutV: st ? r3(st.vKN) : null,
      cutM: st ? r3(st.mKNm) : null,
      maxAbsM: r.momentEnvelope ? r3(r.momentEnvelope.maxAbsMomentKNm) : null,
      govKinds: r.momentEnvelope ? r.momentEnvelope.governing.map((c) => `${c.kind}@z=${c.station.zM}m`) : [],
      barLocalStatus: br.localStatus,
      barProvidedMm2PerM: br.providedMm2PerM !== null ? r2(br.providedMm2PerM) : null,
      barMinMm2PerM: br.minimumMm2PerM !== null ? r2(br.minimumMm2PerM) : null,
      barRhoPct: br.rhoPct !== null ? r3(br.rhoPct) : null,
      barSmaxMm: br.spacingLimitMm,
    },
  };
});

// ======================== PART 5: STAIRCASE (5 EXAMPLES) ========================
const st1In = { ...DEFAULT_STAIR };
const st2In = { ...DEFAULT_STAIR, steps: 14, riseMm: 160, goingMm: 280, widthM: 1.8, waistMm: 225, fcu: 40 as const, barDiaMm: 16 as const, barSpacingMm: 150, imposedKPa: 5.0 };
const st3In = { ...DEFAULT_STAIR, supportLeftMm: 300, supportRightMm: 300 };
const st4In = { ...DEFAULT_STAIR, steps: 15, riseMm: 165, goingMm: 275, waistMm: 150, barDiaMm: 10 as const, barSpacingMm: 250, imposedKPa: 4.0 };
const st5In = { ...DEFAULT_STAIR, widthM: 0.8, includeSelfWeight: false };

const stairExamples = [
  { id: 'ST1', title: '標準 12 級直線梯段（基準算例）· Standard 12-Step Flight (Audit v0.7.0)', inputs: st1In, ratio: 0.25 },
  { id: 'ST2', title: '商廈高人流寬梯段（Qk=5.0 kPa）· High-Occupancy Commercial Flight', inputs: st2In, ratio: 0.5 },
  { id: 'ST3', title: '寬支承墊塊有效跨度控制 · Wide Bearings (Clear Span + Eff. Depth)', inputs: st3In, ratio: 0.25 },
  { id: 'ST4', title: '薄腰板疏配筋觸發局部彎曲不足 · Under-Reinforced Flight (LOCAL FAIL)', inputs: st4In, ratio: 0.5 },
  { id: 'ST5', title: '窄梯寬 B < 1.0 m 與關閉自重敏感度 · Narrow Width (NOT ASSESSED) & SW OFF', inputs: st5In, ratio: 0.25 },
].map(({ id, title, inputs, ratio }) => {
  const r = analyzeStair(inputs);
  const st = stairStation(r, r.spanM * ratio);
  const flexStep = r.steps.find((s) => s.id.includes('flex'));
  const minStep = r.steps.find((s) => s.id.includes('min'));
  return {
    id,
    title,
    keyInputs: inputs,
    outputs: {
      valid: r.valid,
      runM: r3(r.runM),
      riseM: r3(r.riseM),
      slopeDeg: r2((Math.atan2(r.riseM, r.runM) * 180) / Math.PI),
      spanM: r3(r.spanM),
      offsetM: r3(r.offsetM),
      wULS: r3(r.wULS),
      reactionKN: r3(r.reactionKN),
      maxMoment: r3(r.maxMoment),
      cutX: r3(st.xM),
      cutM: r3(st.mKNm),
      cutV: r3(st.vKN),
      cutN: r3(st.nKN),
      flexureStatus: r.flexureStatus,
      dEffMm: r2(r.dMm),
      asReqMm2PerM: r2(r.asReqMm2PerM),
      asMinMm2PerM: r2(r.asMinMm2PerM),
      asProvMm2PerM: r2(r.asProvMm2PerM),
      flexureValue: flexStep?.value ?? '',
      minSteelValue: minStep?.value ?? '',
    },
  };
});

const out = { beam: beamExamples, column: columnExamples, slab: slabExamples, wall: wallExamples, staircase: stairExamples };
fs.writeFileSync('/tmp/manual_examples_v080.json', JSON.stringify(out, null, 2));
console.log('ALL 25 WORKED EXAMPLES COMPUTED OK!');
for (const [part, list] of Object.entries(out)) {
  console.log(`\n=== ${part.toUpperCase()} (${list.length}) ===`);
  for (const item of list as Array<{ id: string; title: string; outputs: Record<string, unknown> }>) {
    console.log(item.id, JSON.stringify(item.outputs));
  }
}
