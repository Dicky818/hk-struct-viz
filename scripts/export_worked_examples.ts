import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_WORKED_EXAMPLES,
  WORKED_EXAMPLES_REVISION,
  WORKED_EXAMPLES_SCHEMA_VERSION,
  WORKED_EXAMPLES_SOLVER_VERSION,
} from '../src/data/workedExamples';
import { analyzeBeam } from '../src/engine/beamSolver';
import { analyzeColumn } from '../src/engine/columnSolver';
import { analyzeSlab } from '../src/engine/slabSolver';
import { analyzeWall, wallStation } from '../src/engine/wallSolver';
import { analyzeWallBars } from '../src/engine/wallDetailing';
import { analyzeStair, stairStation } from '../src/engine/stairSolver';
import { analyzeStairDesign, DEFAULT_STAIR_DESIGN_OPTIONS } from '../src/engine/stairDesign';
import { analyzePadFooting } from '../src/engine/padFootingSolver';
import { analyzePileCap } from '../src/engine/pileCapSolver';
import { DEFAULT_PROJECT_BENCHMARK, evaluateProjectModel } from '../src/engine/projectTransferSolver';

const r4 = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(4)) : null;

const computed = ALL_WORKED_EXAMPLES.map((ex) => {
  if (ex.element === 'beam') {
    const res = analyzeBeam(ex.payload.inputs);
    const lc1 = res.loadCaseResults[0];
    return {
      ...ex,
      solverOutputs: {
        overallStatus: res.overallStatus,
        d_mm: r4(res.d_mm),
        effectiveFlangeWidthMm: r4(res.effectiveFlangeWidthMm),
        selfWeight_kNm: r4(res.selfWeight_kNm),
        wd_kNm: r4(res.wd_kNm),
        maxSagging_kNm: r4(res.maxSagging_kNm),
        maxHogging_kNm: r4(res.maxHogging_kNm),
        governingMoment_kNm: r4(res.governingMoment_kNm),
        maxShear_kN: r4(res.maxShear_kN),
        V_crit_kN: r4(res.shear.V_crit_kN),
        lc1Reactions_kN: lc1?.reactions_kN.map((v) => r4(v)) ?? [],
        lc1MaxSagging_kNm: r4(lc1?.maxSagging_kNm),
        lc1MaxHogging_kNm: r4(lc1?.maxHogging_kNm),
        lc1MaxShear_kN: r4(lc1?.maxShear_kN),
        govSagCaseId: res.governingCaseSagging,
        govHogCaseId: res.governingCaseHogging,
        govShearCaseId: res.governingCaseShear,
        K: r4(res.flexure.K),
        K_prime: r4(res.flexure.K_prime),
        alpha_z: r4(res.flexure.alpha_z),
        flexureM_kNm: r4(res.flexure.M_kNm),
        z_mm: r4(res.flexure.z_mm),
        x_mm: r4(res.flexure.x_mm),
        bComp_mm: r4(res.flexure.bComp_mm),
        flexureMode: res.flexure.mode,
        As_req_mm2: r4(res.flexure.As_req_mm2),
        As_min_mm2: r4(res.flexure.As_min_mm2),
        As_prov_mm2: r4(res.flexure.As_prov_mm2),
        As_prime_req_mm2: r4(res.flexure.As_prime_req_mm2),
        As_prime_prov_mm2: r4(res.flexure.As_prime_prov_mm2),
        mainBarLabel: res.flexure.mainBarLabel,
        compBarLabel: res.flexure.compBarLabel,
        Mu_cap_kNm: r4(res.flexure.Mu_cap_kNm),
        v_MPa: r4(res.shear.v_MPa),
        vc_MPa: r4(res.shear.vc_MPa),
        vr_MPa: r4(res.shear.vr_MPa),
        v_max_MPa: r4(res.shear.v_max_MPa),
        Asv_over_sv: r4(res.shear.Asv_over_sv),
        sv_mm: r4(res.shear.sv_mm),
        linkLabel: res.shear.linkLabel,
        shearStatus: res.shear.status,
        deflBasicRatio: r4(res.deflection.basicRatio),
        deflFs_MPa: r4(res.deflection.fs_MPa),
        deflTensionMF: r4(res.deflection.tensionMF),
        deflCompMF: r4(res.deflection.compMF),
        deflLongSpanFactor: r4(res.deflection.longSpanFactor),
        deflActual: r4(res.deflection.actualRatio),
        deflAllow: r4(res.deflection.allowableRatio),
        deflPass: res.deflection.pass,
      },
    };
  }
  if (ex.element === 'column') {
    const res = analyzeColumn(ex.payload.inputs);
    const g = res.governingCaseResult;
    const lc1 = res.caseResults[0];
    return {
      ...ex,
      solverOutputs: {
        overallStatus: res.overallStatus,
        barSummaryLabel: res.barSummaryLabel,
        Ac_mm2: r4(res.Ag_mm2),
        Asc_mm2: r4(res.Asc_mm2),
        rhoPct: r4(res.rhoPct),
        betaEffX: r4(g.betaEffX),
        betaEffY: r4(g.betaEffY),
        lexM: r4(g.lexM),
        leyM: r4(g.leyM),
        slenderRatioX: r4(g.slenderRatioX),
        slenderRatioY: r4(g.slenderRatioY),
        slenderLimit: g.slenderLimit,
        isSlender: g.isSlender,
        MaddX_kNm: r4(g.MaddX_kNm),
        MaddY_kNm: r4(g.MaddY_kNm),
        Kx: r4(g.Kx),
        govCaseId: g.caseId,
        N_kN: r4(g.N_kN),
        Mdx_kNm: r4(g.Mdx_kNm),
        Mdy_kNm: r4(g.Mdy_kNm),
        dcrExactPct: r4(g.dcrExact * 100),
        dcrSimplifiedPct: r4(g.dcrSimplified * 100),
        lc1AxialRatio: lc1 ? r4((lc1.N_kN * 1000) / (ex.payload.inputs.fcu * res.Ag_mm2)) : null,
        maxAxialRatio: r4(res.detailing.maxAxialRatio),
        lcrGoverningMm: r4(res.detailing.lcrGoverningMm),
        shearStatus: g.shear?.status ?? 'N/A',
      },
    };
  }
  if (ex.element === 'slab') {
    const res = analyzeSlab(ex.payload.inputs);
    const resSwOff = analyzeSlab({ ...ex.payload.inputs, includeSelfWeight: false });
    return {
      ...ex,
      solverOutputs: {
        overallStatus: res.overallStatus,
        selfWeightKPa: r4(res.selfWeightKPa),
        nUlsKPa: r4(res.nUlsKPa),
        nUlsSwOffKPa: r4(resSwOff.nUlsKPa),
        dxMm: r4(res.dxMm),
        dyMm: r4(res.dyMm),
        maxMomentKNmPerM: r4(res.maxMomentKNmPerM),
        maxMomentSwOffKNmPerM: r4(resSwOff.maxMomentKNmPerM),
        govStripLabel: res.governingStrip.label,
        govAsReqMm2PerM: r4(res.governingStrip.AsReqMm2PerM),
        govAsProvMm2PerM: r4(res.governingStrip.AsProvMm2PerM),
        govUtilPct: r4(res.governingStrip.utilRatio * 100),
        slabShearStressMPa: r4(res.slabShearStressMPa),
        slabVcMPa: r4(res.slabVcMPa),
        slabShearStatus: res.slabShearStatus,
        punchApplicable: res.punching.applicable,
        punchStatus: res.punching.applicable ? res.punching.status : null,
        deflBasicRatio: r4(res.deflection.basicRatioTable73),
        deflFs_MPa: r4(res.deflection.serviceStressFsMPa),
        deflTensionMF: r4(res.deflection.tensionModTable74),
        deflCompMF: r4(res.deflection.compModTable75),
        deflLongSpanFactor: r4(res.deflection.longSpanFactor),
        deflActual: r4(res.deflection.actualSpanOverD),
        deflAllow: r4(res.deflection.allowableSpanOverD),
        deflStatus: res.deflection.status,
        wkMm: r4(res.cracking.wkMm),
        crackStatus: res.cracking.status,
      },
    };
  }
  if (ex.element === 'wall') {
    const r = analyzeWall(ex.payload.inputs);
    const st = r.valid ? wallStation(ex.payload.inputs, ex.payload.stationM) : null;
    const br = analyzeWallBars(ex.payload.inputs, ex.payload.bars);
    return {
      ...ex,
      solverOutputs: {
        valid: r.valid,
        lengthThicknessRatio: r4(r.geometryCheck.lengthThicknessRatio),
        areaM2: r4(r.areaM2),
        weightKNm: r4(r.weightKNm),
        wdKNm: ex.payload.inputs.includeSelfWeight ? r4(ex.payload.inputs.gammaG * r.weightKNm) : 0,
        cutZM: ex.payload.stationM,
        cutN_kN: st ? r4(st.nKN) : null,
        cutV_kN: st ? r4(st.vKN) : null,
        cutM_kNm: st ? r4(st.mKNm) : null,
        maxAbsMomentKNm: r.momentEnvelope ? r4(r.momentEnvelope.maxAbsMomentKNm) : null,
        barLocalStatus: br.localStatus,
        barProvidedMm2PerM: br.providedMm2PerM !== null ? r4(br.providedMm2PerM) : null,
        barMinimumMm2PerM: br.minimumMm2PerM !== null ? r4(br.minimumMm2PerM) : null,
        barRhoPct: br.rhoPct !== null ? r4(br.rhoPct) : null,
        barSpacingLimitMm: br.spacingLimitMm,
      },
    };
  }
  // staircase
  if (ex.element === 'staircase') {
    const r = analyzeStair(ex.payload.inputs);
    const ext = analyzeStairDesign(ex.payload.inputs, DEFAULT_STAIR_DESIGN_OPTIONS);
    const st = stairStation(r, r.spanM * ex.payload.stationRatio);
    const ex15 =
      ex.id === 'ST1'
        ? analyzeStair({ ...ex.payload.inputs, finishesKPa: 1.5 })
        : null;
    return {
      ...ex,
      solverOutputs: {
        valid: r.valid,
        runM: r4(r.runM),
        riseM: r4(r.riseM),
        slopeDeg: r4((Math.atan2(r.riseM, r.runM) * 180) / Math.PI),
        spanM: r4(r.spanM),
        selfWeightPlanKPa: r4(r.selfWeightKPa),
        wULS_kNm: r4(r.wULS),
        reactionStrip_kNm: r4(r.reactionKN),
        reactionFullWidth_kN: r4(r.reactionKN * ex.payload.inputs.widthM),
        maxMoment_kNmPerM: r4(r.maxMoment),
        cutXM: r4(st.xM),
        cutM_kNmPerM: r4(st.mKNm),
        cutV_kNPerM: r4(st.vKN),
        cutN_kNPerM: r4(st.nKN),
        dMm: r4(r.dMm),
        asReqMm2PerM: r4(r.asReqMm2),
        asMinMm2PerM: r4(r.asMinMm2),
        asProvMm2PerM: r4(r.asProvMm2),
        flexureStatus: r.flexureStatus,
        extendedDesign: ext.valid
          ? {
              maxLocalShearKNPerM: r4(ext.maxLocalShearKNPerM),
              vShearMPa: r4(ext.vShearMPa),
              vcMPa: r4(ext.vcMPa),
              shearStatus: ext.shearStatus,
              basicLD: ext.basicLD,
              fsMPa: r4(ext.fsMPa),
              mfTension: r4(ext.mfTension),
              flightBonusFactor: r4(ext.flightBonusFactor),
              actualLD: r4(ext.actualLD),
              allowableLD: r4(ext.allowableLD),
              deflectionStatus: ext.deflectionStatus,
              transverseLabel: `T${DEFAULT_STAIR_DESIGN_OPTIONS.transverseDiaMm}@${DEFAULT_STAIR_DESIGN_OPTIONS.transverseSpacingMm}`,
              asTransProvMm2PerM: r4(ext.asTransProvMm2PerM),
              asTransReqMm2PerM: r4(ext.asTransReqMm2PerM),
              transverseStatus: ext.transverseStatus,
              anchorageLengthMm: ext.anchorageLengthMm,
              overallStatus: ext.overallStatus,
            }
          : null,
        ...(ex15
          ? {
              exercise15Finishes: {
                wULS_kNm: r4(ex15.wULS),
                maxMoment_kNmPerM: r4(ex15.maxMoment),
                spanM: r4(ex15.spanM),
              },
            }
          : {}),
      },
    };
  }
  // pad-footing
  if (ex.element === 'pad-footing') {
    const pfRes = analyzePadFooting(ex.payload.inputs);
    const pf5Thick =
      ex.id === 'PF5'
        ? analyzePadFooting({ ...ex.payload.inputs, thicknessMm: 550 })
        : null;
    return {
      ...ex,
      solverOutputs: {
        blocked: pfRes.blocked,
        slsBearingVerdict: pfRes.verdicts.slsBearing,
        slsQMaxGrossKPa: r4(pfRes.sls.grossCorners.qMax),
        slsQMinGrossKPa: r4(pfRes.sls.grossCorners.qMin),
        slsComparedMaxKPa: r4(pfRes.sls.comparedMaxKPa),
        slsKernRatio: r4(pfRes.sls.kernRatio),
        slsIntegralResidualKN: r4(pfRes.sls.integralEquilibriumResidualKN),
        ulsPAvgKPa: r4(pfRes.uls.netCorners.qAvg),
        ulsPMaxKPa: r4(pfRes.uls.netCorners.qMax),
        ulsPMinKPa: r4(pfRes.uls.netCorners.qMin),
        dXMm: r4(pfRes.uls.oneWayShearX.dMm),
        dYMm: r4(pfRes.uls.oneWayShearY.dMm),
        dAvgMm: r4(pfRes.uls.punching.dAvgMm),
        flexureX_M_kNm: r4(pfRes.uls.flexureX.momentKNm),
        flexureX_K: r4(pfRes.uls.flexureX.kValue),
        flexureX_zMm: r4(pfRes.uls.flexureX.zMm),
        flexureX_AsReq: r4(pfRes.uls.flexureX.asReqTotalMm2),
        flexureX_AsMin: r4(pfRes.uls.flexureX.asMinTotalMm2),
        flexureX_AsGov: r4(pfRes.uls.flexureX.asGovTotalMm2),
        flexureX_AsProv: r4(pfRes.uls.flexureX.asProvTotalMm2),
        flexureX_Verdict: pfRes.verdicts.ulsFlexureX,
        flexureY_M_kNm: r4(pfRes.uls.flexureY.momentKNm),
        flexureY_Verdict: pfRes.verdicts.ulsFlexureY,
        oneWayX_V_kN: r4(pfRes.uls.oneWayShearX.shearKN),
        oneWayX_vMPa: r4(pfRes.uls.oneWayShearX.vMPa),
        oneWayX_vcMPa: r4(pfRes.uls.oneWayShearX.vcMPa),
        oneWayX_Verdict: pfRes.verdicts.ulsOneWayShearX,
        punching_u0Mm: r4(pfRes.uls.punching.u0Mm),
        punching_vMaxMPa: r4(pfRes.uls.punching.vMaxMPa),
        punching_u1Mm: r4(pfRes.uls.punching.u1Mm),
        punching_Vp_kN: r4(pfRes.uls.punching.vPunchKN),
        punching_rhoAvgPct: r4(pfRes.uls.punching.rhoAvgPct),
        punching_v1MPa: r4(pfRes.uls.punching.v1MPa),
        punching_vcMPa: r4(pfRes.uls.punching.vcMPa),
        punching_Verdict: pfRes.verdicts.ulsPunching,
        settlementVerdict: pfRes.verdicts.settlement,
        slidingOverturningVerdict: pfRes.verdicts.slidingOverturning,
        ...(pf5Thick
          ? {
              thick550Comparison: {
                punching_v1MPa: r4(pf5Thick.uls.punching.v1MPa),
                punching_vcMPa: r4(pf5Thick.uls.punching.vcMPa),
                punching_Verdict: pf5Thick.verdicts.ulsPunching,
                oneWayX_Verdict: pf5Thick.verdicts.ulsOneWayShearX,
              },
            }
          : {}),
      },
    };
  }

  // pile-cap (PC1–PC5)
  const pcRes = analyzePileCap(ex.payload.inputs);
  const pc1Q3 =
    ex.id === 'PC1'
      ? analyzePileCap({
          ...ex.payload.inputs,
          gkKN: 1200,
          qkKN: 750,
          pileDiaMm: 460,
          barCountX: 13,
          barCountY: 13,
          pileAllowableLoadKN: 650,
        })
      : null;
  return {
    ...ex,
    solverOutputs: {
      blocked: pcRes.blocked,
      overallStatus: pcRes.verdicts.overall,
      pileCount: pcRes.geometry.pileCount,
      capLxMm: r4(pcRes.geometry.capLxMm),
      capLyMm: r4(pcRes.geometry.capLyMm),
      planAreaM2: r4(pcRes.geometry.planAreaM2),
      dDesignMm: r4(pcRes.geometry.dDesignMm),
      spacingRatioX: r4(pcRes.geometry.spacingRatioX),
      maxSpacingRatio: r4(pcRes.geometry.maxSpacingRatio),
      wideSpacingTriggered: pcRes.geometry.wideSpacingTriggered,
      nSlsColKN: r4(pcRes.loads.nSlsColKN),
      nUlsColKN: r4(pcRes.loads.nUlsColKN),
      capSelfWeightKN: r4(pcRes.geometry.capSelfWeightKN),
      pSlsMaxKN: r4(pcRes.loads.pSlsMaxKN),
      pSlsMinKN: r4(pcRes.loads.pSlsMinKN),
      pUlsMaxKN: r4(pcRes.loads.pUlsMaxKN),
      slsUtilMaxPct: r4(pcRes.loads.slsUtilMax * 100),
      tensionPileDetected: pcRes.loads.tensionPileDetected,
      equilibriumResidualKN: r4(pcRes.loads.equilibriumResidualKN),
      tensionPerChordXKN: r4(pcRes.truss.tensionPerChordXKN),
      tensionTotalXKN: r4(pcRes.truss.tensionTotalXKN),
      strutAngleDeg: r4(pcRes.truss.strutAngleDeg),
      asReqXMm2: r4(pcRes.truss.asReqXMm2),
      asMinXMm2: r4(pcRes.truss.asMinXMm2),
      asProvXMm2: r4(pcRes.truss.asProvXMm2),
      asEffXMm2: r4(pcRes.truss.asEffXMm2),
      anchorageLengthMm: r4(pcRes.truss.anchorageLengthMm),
      availableStraightOverhangMm: r4(pcRes.truss.availableStraightOverhangMm),
      bendUpHookRequired: pcRes.truss.bendUpHookRequired,
      u0Mm: r4(pcRes.shear.u0Mm),
      vMaxAppliedMPa: r4(pcRes.shear.vMaxAppliedMPa),
      vMaxAllowMPa: r4(pcRes.shear.vMaxAllowMPa),
      avXMm: r4(pcRes.shear.avXMm),
      bvXMm: r4(pcRes.shear.bvXMm),
      vDesignXKN: r4(pcRes.shear.vDesignXKN),
      vAppliedXMPa: r4(pcRes.shear.vAppliedXMPa),
      vcBaseXMPa: r4(pcRes.shear.vcBaseXMPa),
      enhFactorX: r4(pcRes.shear.enhFactorX),
      vcEnhXMPa: r4(pcRes.shear.vcEnhXMPa),
      vcEffXMPa: r4(pcRes.shear.vcEffXMPa),
      punchingRequired: pcRes.shear.punchingRequired,
      u1Mm: r4(pcRes.shear.u1Mm),
      vPunchKN: r4(pcRes.shear.vPunchKN),
      v1MPa: r4(pcRes.shear.v1MPa),
      vcPunchMPa: r4(pcRes.shear.vcPunchMPa),
      verdicts: pcRes.verdicts,
      ...(pc1Q3
        ? {
            q3Exercise: {
              nUlsColKN: r4(pc1Q3.loads.nUlsColKN),
              asReqXMm2: r4(pc1Q3.truss.asReqXMm2),
              vMaxAppliedMPa: r4(pc1Q3.shear.vMaxAppliedMPa),
              avXMm: r4(pc1Q3.shear.avXMm),
              vcBaseXMPa: r4(pc1Q3.shear.vcBaseXMPa),
              vcEnhXMPa: r4(pc1Q3.shear.vcEnhXMPa),
              vAppliedXMPa: r4(pc1Q3.shear.vAppliedXMPa),
              overall: pc1Q3.verdicts.overall,
            },
          }
        : {}),
    },
  };
});

const projectEval = evaluateProjectModel(DEFAULT_PROJECT_BENCHMARK);

const outPath = path.resolve(process.cwd(), 'src/data/workedExamples.snapshot.json');
fs.writeFileSync(
  outPath,
  JSON.stringify(
    {
      schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
      revision: WORKED_EXAMPLES_REVISION,
      solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
      count: computed.length,
      examples: computed,
      projectBenchmark: {
        model: DEFAULT_PROJECT_BENCHMARK,
        evaluation: {
          valid: projectEval.valid,
          equilibriumByCase: projectEval.equilibriumByCase,
          b1Summary: projectEval.beamSummaries.B1,
          c1Summary: projectEval.columnSummaries.C1,
        },
      },
    },
    null,
    2
  ) + '\n'
);
console.log(`Exported ${computed.length} worked examples to ${outPath}`);
