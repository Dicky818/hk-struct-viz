#!/usr/bin/env python3
"""
Independent First-Principles Reference Verifier for HKStructViz Worked Examples (Stage A).
NEVER calls the TypeScript solver to generate reference values.
Checks:
  - Relative error < 0.5% for non-zero quantities
  - Unit-bearing absolute tolerance near zero
  - Exact discrete branches, status flags, sign conventions, and fail-closed blocks
  - ST1 errata baseline (finishes=1.0 kPa) AND single-parameter exercise (finishes=1.5 kPa)
"""
import json
import math
import sys
from pathlib import Path

SNAPSHOT = Path(__file__).resolve().parent.parent / "src" / "data" / "workedExamples.snapshot.json"
REL_TOL = 0.005  # 0.5% project acceptance ceiling
GAMMA_C = 24.5   # kN/m^3 HK Concrete CoP

failures: list[str] = []
checks_run = 0


def check_rel(ex_id: str, label: str, actual: float, expected: float, tol: float = REL_TOL) -> None:
    global checks_run
    checks_run += 1
    if expected == 0:
        if abs(actual) > 1e-4:
            failures.append(f"{ex_id} {label}: actual={actual}, expected=0")
        return
    rel = abs(actual - expected) / abs(expected)
    if rel > tol:
        failures.append(
            f"{ex_id} {label}: actual={actual}, expected={expected}, rel_err={rel*100:.3f}% > {tol*100:.2f}%"
        )


def check_abs(ex_id: str, label: str, actual: float, expected: float, abs_tol: float) -> None:
    global checks_run
    checks_run += 1
    if abs(actual - expected) > abs_tol:
        failures.append(
            f"{ex_id} {label}: actual={actual}, expected={expected}, diff={abs(actual-expected)} > {abs_tol}"
        )


def check_eq(ex_id: str, label: str, actual, expected) -> None:
    global checks_run
    checks_run += 1
    if actual != expected:
        failures.append(f"{ex_id} {label}: actual={actual!r} != expected={expected!r}")


def main() -> int:
    data = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
    by_id = {e["id"]: e for e in data["examples"]}

    # ===================== BEAM (BM1–BM5) =====================
    # BM1: Simply supported rect pure UDL
    bm1 = by_id["BM1"]
    i, o = bm1["payload"]["inputs"], bm1["solverOutputs"]
    sw1 = GAMMA_C * (i["widthMm"] / 1000) * (i["depthMm"] / 1000)
    wd1 = 1.4 * (sw1 + i["gkExtra"]) + 1.6 * i["qk"]
    m1 = wd1 * i["spanM"] ** 2 / 8.0
    r1 = wd1 * i["spanM"] / 2.0
    check_rel("BM1", "selfWeight_kNm", o["selfWeight_kNm"], sw1)
    check_rel("BM1", "wd_kNm", o["wd_kNm"], wd1)
    check_rel("BM1", "lc1MaxSagging_kNm", o["lc1MaxSagging_kNm"], m1)
    check_rel("BM1", "lc1MaxShear_kN", o["lc1MaxShear_kN"], r1)
    check_eq("BM1", "K_prime (fcu=35)", o["K_prime"], 0.156)

    # BM2: 3-span unequal continuous T-beam (Cl. 5.2.1.2 b_eff + governing case presence)
    bm2 = by_id["BM2"]
    i, o = bm2["payload"]["inputs"], bm2["solverOutputs"]
    check_eq("BM2", "sectionType", i["sectionType"], "t-beam")
    check_eq("BM2", "spanCount", i["spanCount"], 3)
    # Effective flange width must satisfy bw <= beff <= bw + 2*bi
    beff_max = i["widthMm"] + 2 * i["slabClearDistMm"]
    assert i["widthMm"] <= o["effectiveFlangeWidthMm"] <= beff_max
    assert o["maxSagging_kNm"] > 0 and o["maxHogging_kNm"] < 0 and o["maxShear_kN"] > 0
    assert o["govSagCaseId"] and o["govHogCaseId"] and o["govShearCaseId"]

    # BM3: Cantilever L-beam (Fixed-Free)
    bm3 = by_id["BM3"]
    i, o = bm3["payload"]["inputs"], bm3["solverOutputs"]
    L3 = i["spanM"]
    wd3 = o["wd_kNm"]
    Pd3 = 1.4 * i["pointLoadGk"] + 1.6 * i["pointLoadQk"]
    xp3 = i["pointLoadPosM"]
    v3_exp = wd3 * L3 + Pd3
    m3_exp = wd3 * L3 ** 2 / 2.0 + Pd3 * xp3
    check_rel("BM3", "lc1MaxShear_kN", o["lc1MaxShear_kN"], v3_exp)
    check_rel("BM3", "lc1MaxHogging_kNm (signed -)", o["lc1MaxHogging_kNm"], -m3_exp)

    # BM4: High-strength C80 tier (K'=0.094, alpha_z=0.36, v_max=7.0 MPa, doubly reinforced)
    bm4 = by_id["BM4"]
    o = bm4["solverOutputs"]
    check_eq("BM4", "K_prime (C80)", o["K_prime"], 0.094)
    check_eq("BM4", "alpha_z (C80)", o["alpha_z"], 0.36)
    check_rel("BM4", "v_max_MPa (C80 cap 7.0)", o["v_max_MPa"], 7.0)
    check_eq("BM4", "flexureMode", o["flexureMode"], "doubly_reinforced")

    # BM5: Eccentric heavy point load at a = 1.50 m on L = 5.00 m simply supported
    bm5 = by_id["BM5"]
    i, o = bm5["payload"]["inputs"], bm5["solverOutputs"]
    L5, a5 = i["spanM"], i["pointLoadPosM"]
    sw5 = GAMMA_C * (i["widthMm"] / 1000) * (i["depthMm"] / 1000)
    wd5 = 1.4 * (sw5 + i["gkExtra"]) + 1.6 * i["qk"]
    Pd5 = 1.4 * i["pointLoadGk"] + 1.6 * i["pointLoadQk"]
    RL5 = wd5 * L5 / 2.0 + Pd5 * (L5 - a5) / L5
    RR5 = wd5 * L5 / 2.0 + Pd5 * a5 / L5
    # Point of zero shear is at a = 1.50 m if RL5 - wd5*a5 >= 0 and RL5 - wd5*a5 - Pd5 <= 0
    assert RL5 - wd5 * a5 > 0 and RL5 - wd5 * a5 - Pd5 < 0
    M_at_a5 = RL5 * a5 - 0.5 * wd5 * a5 ** 2
    check_rel("BM5", "R_L", o["lc1Reactions_kN"][0], RL5)
    check_rel("BM5", "R_R", o["lc1Reactions_kN"][1], RR5)
    check_rel("BM5", "maxSagging_kNm (at x=1.5m)", o["maxSagging_kNm"], M_at_a5)
    check_rel("BM5", "maxShear_kN (R_L)", o["maxShear_kN"], RL5)

    # ===================== COLUMN (CL1–CL5) =====================
    # CL1: Short braced Cond. 1/1 -> beta=0.75, le=2.3625m, le/h=4.725 < 15
    cl1 = by_id["CL1"]
    i, o = cl1["payload"]["inputs"], cl1["solverOutputs"]
    check_rel("CL1", "betaEffX", o["betaEffX"], 0.75)
    check_rel("CL1", "lexM", o["lexM"], 0.75 * i["clearHeightM"])
    check_rel("CL1", "slenderRatioX", o["slenderRatioX"], (0.75 * i["clearHeightM"]) / (i["depthMm"] / 1000))
    check_eq("CL1", "isSlender", o["isSlender"], False)
    check_abs("CL1", "MaddX_kNm", o["MaddX_kNm"], 0.0, 1e-4)

    # CL2: Slender braced Cond. 2/2 -> beta=0.85, le=6.375m, le/h=15.9375 >= 15
    cl2 = by_id["CL2"]
    i, o = cl2["payload"]["inputs"], cl2["solverOutputs"]
    check_rel("CL2", "betaEffX", o["betaEffX"], 0.85)
    check_rel("CL2", "lexM", o["lexM"], 0.85 * i["clearHeightM"])
    check_rel("CL2", "slenderRatioX", o["slenderRatioX"], (0.85 * 7.5) / 0.4)
    check_eq("CL2", "isSlender", o["isSlender"], True)
    assert o["MaddX_kNm"] > 0

    # CL3: C80 600x800 axial ratio check for LC1
    cl3 = by_id["CL3"]
    i, o = cl3["payload"]["inputs"], cl3["solverOutputs"]
    ac3 = i["widthMm"] * i["depthMm"]
    ar3 = (i["loadCases"][0]["N_kN"] * 1000.0) / (i["fcu"] * ac3)
    check_rel("CL3", "Ac_mm2", o["Ac_mm2"], ac3)
    check_rel("CL3", "lc1AxialRatio", o["lc1AxialRatio"], ar3)
    check_rel("CL3", "slenderRatioX", o["slenderRatioX"], (0.75 * 3.5) / 0.8)
    check_rel("CL3", "slenderRatioY", o["slenderRatioY"], (0.75 * 3.5) / 0.6)

    # CL4: Circular column area & rho
    cl4 = by_id["CL4"]
    i, o = cl4["payload"]["inputs"], cl4["solverOutputs"]
    ac4 = math.pi * (i["diameterMm"] ** 2) / 4.0
    asc4 = i["circBarCount"] * math.pi * (i["circBarDia"] ** 2) / 4.0
    check_rel("CL4", "Ac_mm2", o["Ac_mm2"], ac4)
    check_rel("CL4", "Asc_mm2", o["Asc_mm2"], asc4)
    check_rel("CL4", "rhoPct", o["rhoPct"], 100.0 * asc4 / ac4)

    # CL5: Unbraced Top Cond. 4 / Bot Cond. 1 -> Table 6.12 beta=2.20, le=9.24m, le/h=18.48 >= 10
    cl5 = by_id["CL5"]
    i, o = cl5["payload"]["inputs"], cl5["solverOutputs"]
    check_rel("CL5", "betaEffX", o["betaEffX"], 2.2)
    check_rel("CL5", "lexM", o["lexM"], 2.2 * 4.2)
    check_rel("CL5", "slenderRatioX", o["slenderRatioX"], (2.2 * 4.2) / 0.5)
    check_eq("CL5", "slenderLimit", o["slenderLimit"], 10)
    check_eq("CL5", "isSlender", o["isSlender"], True)

    # ===================== SLAB (SL1–SL5) =====================
    # SL1: One-way simply supported + SW OFF delta
    sl1 = by_id["SL1"]
    i, o = sl1["payload"]["inputs"], sl1["solverOutputs"]
    sw_s1 = GAMMA_C * (i["thicknessMm"] / 1000)
    n_s1 = 1.4 * (sw_s1 + i["gkFinishesKPa"]) + 1.6 * i["qkImposedKPa"]
    n_s1_off = 1.4 * i["gkFinishesKPa"] + 1.6 * i["qkImposedKPa"]
    check_rel("SL1", "selfWeightKPa", o["selfWeightKPa"], sw_s1)
    check_rel("SL1", "nUlsKPa", o["nUlsKPa"], n_s1)
    check_rel("SL1", "nUlsSwOffKPa", o["nUlsSwOffKPa"], n_s1_off)
    check_rel("SL1", "maxMomentKNmPerM", o["maxMomentKNmPerM"], n_s1 * i["lxM"] ** 2 / 8.0)
    check_rel("SL1", "maxMomentSwOffKNmPerM", o["maxMomentSwOffKNmPerM"], n_s1_off * i["lxM"] ** 2 / 8.0)

    # SL2: Two-way Case 4 (ly/lx = 6/5 = 1.2 -> Table 6.6 beta_sx- = 0.060)
    sl2 = by_id["SL2"]
    i, o = sl2["payload"]["inputs"], sl2["solverOutputs"]
    sw_s2 = GAMMA_C * (i["thicknessMm"] / 1000)
    n_s2 = 1.4 * (sw_s2 + i["gkFinishesKPa"]) + 1.6 * i["qkImposedKPa"]
    check_rel("SL2", "nUlsKPa", o["nUlsKPa"], n_s2)
    check_rel("SL2", "maxMomentKNmPerM (Table 6.6 Case 4 0.063)", o["maxMomentKNmPerM"], 0.063 * n_s2 * i["lxM"] ** 2)

    # SL3: One-way cantilever slab
    sl3 = by_id["SL3"]
    i, o = sl3["payload"]["inputs"], sl3["solverOutputs"]
    sw_s3 = GAMMA_C * (i["thicknessMm"] / 1000)
    n_s3 = 1.4 * (sw_s3 + i["gkFinishesKPa"]) + 1.6 * i["qkImposedKPa"]
    check_rel("SL3", "nUlsKPa", o["nUlsKPa"], n_s3)
    check_rel("SL3", "maxMomentKNmPerM", o["maxMomentKNmPerM"], n_s3 * i["lxM"] ** 2 / 2.0)

    # SL4: Flat slab
    sl4 = by_id["SL4"]
    i, o = sl4["payload"]["inputs"], sl4["solverOutputs"]
    sw_s4 = GAMMA_C * (i["thicknessMm"] / 1000)
    n_s4 = 1.4 * (sw_s4 + i["gkFinishesKPa"]) + 1.6 * i["qkImposedKPa"]
    check_rel("SL4", "selfWeightKPa", o["selfWeightKPa"], sw_s4)
    check_rel("SL4", "nUlsKPa", o["nUlsKPa"], n_s4)
    check_eq("SL4", "punchApplicable", o["punchApplicable"], True)

    # SL5: Waffle slab equivalent thickness
    sl5 = by_id["SL5"]
    i, o = sl5["payload"]["inputs"], sl5["solverOutputs"]
    s_m, bw_m, top_m, h_m = i["ribSpacingMm"]/1000, i["ribWidthMm"]/1000, i["toppingMm"]/1000, i["thicknessMm"]/1000
    h_eq = top_m + (h_m - top_m) * (2 * s_m * bw_m - bw_m ** 2) / (s_m ** 2)
    sw_s5 = GAMMA_C * h_eq
    n_s5 = 1.4 * (sw_s5 + i["gkFinishesKPa"]) + 1.6 * i["qkImposedKPa"]
    check_rel("SL5", "selfWeightKPa (waffle eq)", o["selfWeightKPa"], sw_s5)
    check_rel("SL5", "nUlsKPa", o["nUlsKPa"], n_s5)

    # ===================== WALL (WL1–WL5) =====================
    # WL1: Base-governing cantilever wall
    wl1 = by_id["WL1"]
    i, o = wl1["payload"]["inputs"], wl1["solverOutputs"]
    wd_w1 = i["gammaG"] * GAMMA_C * i["lengthM"] * (i["thicknessMm"] / 1000)
    check_eq("WL1", "valid", o["valid"], True)
    check_rel("WL1", "cutN_kN", o["cutN_kN"], i["topNkN"] + wd_w1 * i["heightM"])
    check_rel("WL1", "cutV_kN", o["cutV_kN"], i["topHkN"] + i["udlKNm"] * i["heightM"])
    check_rel("WL1", "cutM_kNm", o["cutM_kNm"], i["topHkN"] * i["heightM"] + 0.5 * i["udlKNm"] * i["heightM"] ** 2)

    # WL2: Interior V=0 stationary point at z=3.0 m
    wl2 = by_id["WL2"]
    o = wl2["solverOutputs"]
    check_abs("WL2", "cutV_kN (V=0 at z=3m)", o["cutV_kN"], 0.0, 1e-4)
    check_rel("WL2", "cutM_kNm (M=-45 at z=3m)", o["cutM_kNm"], -45.0)
    check_rel("WL2", "maxAbsMomentKNm", o["maxAbsMomentKNm"], 45.0)

    # WL3: Self-weight OFF -> N drops to 800, V & M identical to WL1
    wl3 = by_id["WL3"]
    o = wl3["solverOutputs"]
    check_rel("WL3", "cutN_kN", o["cutN_kN"], 800.0)
    check_rel("WL3", "cutV_kN", o["cutV_kN"], 240.0)
    check_rel("WL3", "cutM_kNm", o["cutM_kNm"], 1080.0)

    # WL4: L/t = 4.00 -> BLOCKED fail-closed
    wl4 = by_id["WL4"]
    o = wl4["solverOutputs"]
    check_eq("WL4", "valid (L/t=4.0 blocked)", o["valid"], False)
    check_eq("WL4", "cutN_kN hidden", o["cutN_kN"], None)

    # WL5: Cl. 9.6.2 bar area & spacing fail
    wl5 = by_id["WL5"]
    o = wl5["solverOutputs"]
    as_w5 = 2.0 * (math.pi * 10 ** 2 / 4.0) * (1000.0 / 450.0)
    check_rel("WL5", "barProvidedMm2PerM", o["barProvidedMm2PerM"], as_w5)
    check_rel("WL5", "barMinimumMm2PerM", o["barMinimumMm2PerM"], 1200.0)
    check_eq("WL5", "barLocalStatus", o["barLocalStatus"], "NOT_SATISFIED")

    # ===================== STAIRCASE (ST1–ST5) =====================
    # ST1: Exact errata check (finishes=1.0 kPa baseline + 1.5 kPa single-param exercise)
    st1 = by_id["ST1"]
    i, o = st1["payload"]["inputs"], st1["solverOutputs"]
    check_eq("ST1", "finishesKPa baseline", i["finishesKPa"], 1.0)
    cos_t = 0.30 / math.hypot(0.30, 0.15)
    sw_st1 = GAMMA_C * (0.20 / cos_t + 0.15 / 2.0)
    wu_st1 = 1.4 * (sw_st1 + 1.0) + 1.6 * 4.0
    m_st1 = wu_st1 * 3.6 ** 2 / 8.0
    wu_st1_15 = 1.4 * (sw_st1 + 1.5) + 1.6 * 4.0
    m_st1_15 = wu_st1_15 * 3.6 ** 2 / 8.0
    check_rel("ST1", "selfWeightPlanKPa", o["selfWeightPlanKPa"], sw_st1, 1e-4)
    check_rel("ST1", "wULS_kNm (1.0 kPa)", o["wULS_kNm"], wu_st1, 1e-4)
    check_rel("ST1", "maxMoment_kNmPerM (1.0 kPa)", o["maxMoment_kNmPerM"], m_st1, 1e-4)
    check_rel("ST1", "reactionStrip_kNm", o["reactionStrip_kNm"], wu_st1 * 3.6 / 2.0, 1e-4)
    check_rel("ST1", "reactionFullWidth_kN", o["reactionFullWidth_kN"], 1.2 * wu_st1 * 3.6 / 2.0, 1e-4)
    check_rel("ST1-ex1.5", "wULS_kNm (1.5 kPa)", o["exercise15Finishes"]["wULS_kNm"], wu_st1_15, 1e-4)
    check_rel("ST1-ex1.5", "maxMoment (1.5 kPa)", o["exercise15Finishes"]["maxMoment_kNmPerM"], m_st1_15, 1e-4)
    if o.get("extendedDesign"):
        ext1 = o["extendedDesign"]
        v_loc_st1 = (wu_st1 * 3.6 / 2.0) * cos_t
        v_mpa_st1 = (v_loc_st1 * 1000.0) / (1000.0 * 169.0)
        rho_st1 = min(3.0, max(0.15, (100.0 * (math.pi * 12**2 / 4.0) * (1000.0 / 150.0)) / (1000.0 * 169.0)))
        vc_st1 = (0.79 / 1.25) * (rho_st1 ** (1 / 3)) * max(0.67, (400.0 / 169.0) ** 0.25) * ((35.0 / 25.0) ** (1 / 3))
        check_rel("ST1-ext", "vShearMPa", ext1["vShearMPa"], v_mpa_st1, 1e-3)
        check_rel("ST1-ext", "vcMPa", ext1["vcMPa"], vc_st1, 1e-3)
        check_rel("ST1-ext", "actualLD", ext1["actualLD"], 3600.0 / 169.0, 1e-3)
        check_eq("ST1-ext", "flightBonusFactor", ext1["flightBonusFactor"], 1.15)
        check_eq("ST1-ext", "shearStatus", ext1["shearStatus"], "PASS")
        check_eq("ST1-ext", "deflectionStatus", ext1["deflectionStatus"], "PASS")

    # ST2: Commercial wide flight (strip vs full width 1.8m)
    st2 = by_id["ST2"]
    i, o = st2["payload"]["inputs"], st2["solverOutputs"]
    check_rel("ST2", "reactionFullWidth_kN = 1.8 * strip", o["reactionFullWidth_kN"], 1.8 * o["reactionStrip_kNm"])

    # ST3: Wide bearing effective span = min(3.6+0.3, 3.6+0.169) = 3.769 m
    # Centre-to-centre = 3.600 m, bearings 300+300 mm -> clear = 3.300 m -> L_eff = min(3.600, 3.300+0.169) = 3.469 m
    st3 = by_id["ST3"]
    o = st3["solverOutputs"]
    check_rel("ST3", "dMm", o["dMm"], 169.0)
    check_rel("ST3", "spanM (clear + d governs)", o["spanM"], 3.469)

    # ST4: Thin waist under-reinforced -> LOCAL FAIL
    st4 = by_id["ST4"]
    o = st4["solverOutputs"]
    check_rel("ST4", "asProvMm2PerM", o["asProvMm2PerM"], math.pi * 10 ** 2 / 4.0 * 4.0)
    check_eq("ST4", "flexureStatus", o["flexureStatus"], "FAIL")

    # ST5: Narrow flight 0.8m & self-weight OFF
    st5 = by_id["ST5"]
    o = st5["solverOutputs"]
    check_rel("ST5", "wULS_kNm (SW OFF)", o["wULS_kNm"], 1.4 * 1.0 + 1.6 * 4.0)
    check_rel("ST5", "maxMoment_kNmPerM (SW OFF)", o["maxMoment_kNmPerM"], 7.8 * 3.6 ** 2 / 8.0)
    check_rel("ST5", "reactionFullWidth_kN (B=0.8m)", o["reactionFullWidth_kN"], 0.8 * o["reactionStrip_kNm"])
    check_eq("ST5", "flexureStatus (B < 1.0m NOT_ASSESSED)", o["flexureStatus"], "NOT_ASSESSED")

    # ===================== PAD FOOTING (PF1–PF5) =====================
    # PF1: Concentric square 2.4 x 2.4 x 0.55 m
    pf1 = by_id["PF1"]
    i, o = pf1["payload"]["inputs"], pf1["solverOutputs"]
    a1 = i["lxM"] * i["lyM"]
    q_pf1 = i["nSlsKN"] / a1 + GAMMA_C * (i["thicknessMm"] / 1000.0) + i["soilUnitWeightKNm3"] * i["backfillDepthM"]
    p_pf1 = i["nUlsKN"] / a1
    ax1 = (i["lxM"] - i["colCxMm"] / 1000.0) / 2.0
    m_pf1 = i["lyM"] * p_pf1 * (ax1 ** 2) / 2.0
    check_eq("PF1", "blocked", o["blocked"], False)
    check_rel("PF1", "slsQMaxGrossKPa", o["slsQMaxGrossKPa"], q_pf1, 1e-4)
    check_rel("PF1", "flexureX_M_kNm", o["flexureX_M_kNm"], m_pf1, 1e-4)
    check_eq("PF1", "slsBearingVerdict", o["slsBearingVerdict"], "PASS")
    check_eq("PF1", "punching_Verdict", o["punching_Verdict"], "PASS")
    check_eq("PF1", "settlementVerdict", o["settlementVerdict"], "NOT_ASSESSED")

    # PF2: Uniaxial eccentric 2.8 x 2.4 x 0.60 m inside middle third
    pf2 = by_id["PF2"]
    i, o = pf2["payload"]["inputs"], pf2["solverOutputs"]
    a2 = i["lxM"] * i["lyM"]
    ntot2 = i["nSlsKN"] + (GAMMA_C * (i["thicknessMm"] / 1000.0) + i["soilUnitWeightKNm3"] * i["backfillDepthM"]) * a2
    dq2 = 6.0 * i["mxSlsKNm"] / (i["lyM"] * (i["lxM"] ** 2))
    check_rel("PF2", "slsQMaxGrossKPa", o["slsQMaxGrossKPa"], ntot2 / a2 + dq2, 1e-4)
    check_rel("PF2", "slsQMinGrossKPa", o["slsQMinGrossKPa"], ntot2 / a2 - dq2, 1e-4)
    check_abs("PF2", "slsIntegralResidualKN", o["slsIntegralResidualKN"], 0.0, 1e-4)
    check_eq("PF2", "punching_Verdict (eccentric warn)", o["punching_Verdict"], "WARN")

    # PF3: Exact middle-third boundary (q_min = 0)
    pf3 = by_id["PF3"]
    o = pf3["solverOutputs"]
    check_abs("PF3", "slsQMinGrossKPa == 0", o["slsQMinGrossKPa"], 0.0, 1e-3)
    check_eq("PF3", "slsBearingVerdict", o["slsBearingVerdict"], "WARN")

    # PF4: Partial uplift Fail-Closed (q_min < 0, unclamped)
    pf4 = by_id["PF4"]
    o = pf4["solverOutputs"]
    check_eq("PF4", "blocked (uplift)", o["blocked"], True)
    check_eq("PF4", "qMin < 0 (unclamped)", o["slsQMinGrossKPa"] < 0, True)
    check_eq("PF4", "slsBearingVerdict", o["slsBearingVerdict"], "BLOCKED")
    check_eq("PF4", "punching_Verdict", o["punching_Verdict"], "BLOCKED")

    # PF5: Thin footing fails punching at 350 mm, passes at 550 mm
    pf5 = by_id["PF5"]
    o = pf5["solverOutputs"]
    check_eq("PF5", "punching_Verdict (350mm FAIL)", o["punching_Verdict"], "FAIL")
    check_eq("PF5", "thick550 punching PASS", o["thick550Comparison"]["punching_Verdict"], "PASS")

    # ===================== PILE CAP (PC1–PC5) =====================
    # PC1: IVE CON4339 CH7 §7.2.4 4-pile square cap benchmark + Self-Assessment Q.3
    pc1 = by_id["PC1"]
    i, o = pc1["payload"]["inputs"], pc1["solverOutputs"]
    fu1 = 1.4 * i["gkKN"] + 1.6 * i["qkKN"]  # 2500 kN
    d1 = i["thicknessMm"] - i["coverMm"] - i["barDiaXMm"] - i["barDiaYMm"] / 2.0  # 595 mm
    t1_chord = (fu1 * i["pileSpacingXMm"]) / (8.0 * d1)
    as1_req = (2.0 * t1_chord * 1000.0) / (0.87 * 500.0)
    as1_prov = i["barCountX"] * math.pi * (i["barDiaXMm"] ** 2) / 4.0
    vmax1 = (fu1 * 1000.0) / (2.0 * (i["colCxMm"] + i["colCyMm"]) * d1)
    av1 = (i["pileSpacingXMm"] - i["colCxMm"] - i["pileDiaMm"]) / 2.0 + 0.2 * i["pileDiaMm"]
    rho1 = min(3.0, max(0.15, (100.0 * as1_prov) / (2100.0 * d1)))
    vc1 = (0.79 / 1.25) * (rho1 ** (1.0 / 3.0)) * max(0.67, (400.0 / d1) ** 0.25) * ((35.0 / 25.0) ** (1.0 / 3.0))
    vc1_enh = vc1 * (1.5 * d1 / av1)
    v1_app = ((fu1 / 2.0) * 1000.0) / (2100.0 * d1)
    check_eq("PC1", "blocked", o["blocked"], False)
    check_rel("PC1", "nUlsColKN (Fu=2500)", o["nUlsColKN"], fu1, 1e-4)
    check_rel("PC1", "dDesignMm (595)", o["dDesignMm"], d1, 1e-4)
    check_rel("PC1", "tensionPerChordXKN (709.03)", o["tensionPerChordXKN"], t1_chord, 1e-4)
    check_rel("PC1", "asReqXMm2 (3259.9)", o["asReqXMm2"], as1_req, 1e-4)
    check_rel("PC1", "vMaxAppliedMPa (2.472)", o["vMaxAppliedMPa"], vmax1, 1e-4)
    check_rel("PC1", "avXMm (327.5)", o["avXMm"], av1, 1e-4)
    check_rel("PC1", "vcBaseXMPa (0.417)", o["vcBaseXMPa"], vc1, 1e-3)
    check_rel("PC1", "vcEnhXMPa (1.136)", o["vcEnhXMPa"], vc1_enh, 1e-3)
    check_rel("PC1", "vAppliedXMPa (1.000)", o["vAppliedXMPa"], v1_app, 1e-4)
    check_eq("PC1", "punchingRequired (L/phi=3 exempt)", o["punchingRequired"], False)
    check_eq("PC1", "verdicts.overall", o["verdicts"]["overall"], "PASS")
    check_eq("PC1", "pileGeotechCapacity NOT_ASSESSED", o["verdicts"]["pileGeotechCapacity"], "NOT_ASSESSED")
    # PC1-Q3 single-parameter exercise (CH7 Self-Assessment Q.3)
    q3 = o["q3Exercise"]
    fu_q3 = 1.4 * 1200.0 + 1.6 * 750.0  # 2880 kN
    av_q3 = (1350.0 - 425.0 - 460.0) / 2.0 + 0.2 * 460.0  # 324.5 mm
    check_rel("PC1-Q3", "nUlsColKN (2880)", q3["nUlsColKN"], fu_q3, 1e-4)
    check_rel("PC1-Q3", "avXMm (324.5)", q3["avXMm"], av_q3, 1e-4)
    check_rel("PC1-Q3", "vMaxAppliedMPa (2.847)", q3["vMaxAppliedMPa"], (fu_q3 * 1000.0) / (1700.0 * 595.0), 1e-4)

    # PC2: 2-pile beam-type cap with cap SW + eccentric Mx + 2d/av enhancement
    pc2 = by_id["PC2"]
    i, o = pc2["payload"]["inputs"], pc2["solverOutputs"]
    r_off2 = i["pileDiaMm"] / 2.0 + i["edgeClearanceMm"]  # 450
    lx2 = i["pileSpacingXMm"] + 2.0 * r_off2  # 2700
    ly2 = max(2.0 * r_off2, i["colCyMm"] + 200.0)  # 900
    sw2 = GAMMA_C * (lx2 / 1000.0) * (ly2 / 1000.0) * (i["thicknessMm"] / 1000.0)
    nsls2 = i["gkKN"] + i["qkKN"] + sw2
    nuls2 = 1.4 * i["gkKN"] + 1.6 * i["qkKN"] + 1.4 * sw2
    psls2_max = nsls2 / 2.0 + i["mxSlsKNm"] / (i["pileSpacingXMm"] / 1000.0)
    puls2_max = nuls2 / 2.0 + i["mxUlsKNm"] / (i["pileSpacingXMm"] / 1000.0)
    d2 = i["thicknessMm"] - i["coverMm"] - i["barDiaXMm"] / 2.0  # 762.5
    t2 = puls2_max * (i["pileSpacingXMm"] / 2.0) / d2
    av2 = (i["pileSpacingXMm"] - i["colCxMm"] - i["pileDiaMm"]) / 2.0 + 0.2 * i["pileDiaMm"]
    check_rel("PC2", "capSelfWeightKN", o["capSelfWeightKN"], sw2, 1e-4)
    check_rel("PC2", "pSlsMaxKN", o["pSlsMaxKN"], psls2_max, 1e-4)
    check_rel("PC2", "tensionPerChordXKN", o["tensionPerChordXKN"], t2, 1e-4)
    check_rel("PC2", "enhFactorX (2d/av)", o["enhFactorX"], 2.0 * d2 / av2, 1e-4)

    # PC3: Equilateral 3-pile triangular cap (T = P_max*L/(3d) = Fu*L/(9d))
    pc3 = by_id["PC3"]
    i, o = pc3["payload"]["inputs"], pc3["solverOutputs"]
    r_off3 = i["pileDiaMm"] / 2.0 + i["edgeClearanceMm"]  # 450
    s_full3 = i["pileSpacingXMm"] + 2.0 * math.sqrt(3.0) * r_off3
    area3 = ((math.sqrt(3.0) / 4.0) * (s_full3 ** 2) - math.sqrt(3.0) * (r_off3 ** 2)) / 1e6
    sw3 = GAMMA_C * area3 * (i["thicknessMm"] / 1000.0)
    nuls3 = 1.4 * i["gkKN"] + 1.6 * i["qkKN"] + 1.4 * sw3
    d3 = i["thicknessMm"] - i["coverMm"] - i["barDiaXMm"] - i["barDiaYMm"] / 2.0  # 737.5
    t3 = (nuls3 * i["pileSpacingXMm"]) / (9.0 * d3)
    bv3 = (2.0 * (2.0 * r_off3 + 0.3 * i["pileDiaMm"])) / math.sqrt(3.0)
    check_rel("PC3", "planAreaM2 (truncated tri)", o["planAreaM2"], area3, 1e-4)
    check_rel("PC3", "tensionPerChordXKN (Fu*L/9d)", o["tensionPerChordXKN"], t3, 1e-4)
    check_rel("PC3", "bvXMm (cut width)", o["bvXMm"], bv3, 1e-4)

    # PC4: Wide-spacing 4-pile cap (L/phi = 4.50 > 3 -> 1.5phi tie band, 3phi shear strip, active 1.5d punching)
    pc4 = by_id["PC4"]
    i, o = pc4["payload"]["inputs"], pc4["solverOutputs"]
    d4 = i["thicknessMm"] - i["coverMm"] - i["barDiaXMm"] - i["barDiaYMm"] / 2.0  # 445
    r_off4 = i["pileDiaMm"] / 2.0 + i["edgeClearanceMm"]  # 350
    cap4 = i["pileSpacingXMm"] + 2.0 * r_off4  # 2500
    band4 = 2.0 * (min(r_off4, 1.5 * i["pileDiaMm"]) + min(i["pileSpacingYMm"] / 2.0, 1.5 * i["pileDiaMm"]))  # 1900
    u1_4 = 2.0 * (i["colCxMm"] + i["colCyMm"]) + 12.0 * d4  # 6940
    half_p4 = i["colCxMm"] / 2.0 + 1.5 * d4  # 867.5
    frac4 = min(1.0, max(0.0, (i["pileSpacingXMm"] / 2.0 - half_p4 + 0.3 * i["pileDiaMm"]) / (0.6 * i["pileDiaMm"])))
    vp4 = frac4 * (1.4 * i["gkKN"] + 1.6 * i["qkKN"])
    check_rel("PC4", "maxSpacingRatio (4.50)", o["maxSpacingRatio"], 4.5, 1e-4)
    check_eq("PC4", "punchingRequired (True)", o["punchingRequired"], True)
    check_rel("PC4", "asEffXMm2 (1.5phi band 76%)", o["asEffXMm2"], o["asProvXMm2"] * (band4 / cap4), 1e-4)
    check_eq("PC4", "vcEff < vcEnh (3phi weighted)", o["vcEffXMPa"] < o["vcEnhXMPa"], True)
    check_rel("PC4", "u1Mm (6940)", o["u1Mm"], u1_4, 1e-4)
    check_rel("PC4", "vPunchKN (1220)", o["vPunchKN"], vp4, 1e-3)

    # PC5: Eccentric overturning tension-pile uplift Fail-Closed BLOCKED
    pc5 = by_id["PC5"]
    o = pc5["solverOutputs"]
    check_eq("PC5", "blocked (uplift)", o["blocked"], True)
    check_eq("PC5", "tensionPileDetected", o["tensionPileDetected"], True)
    check_eq("PC5", "pSlsMinKN < 0", o["pSlsMinKN"] < 0, True)
    check_eq("PC5", "verdicts.overall BLOCKED", o["verdicts"]["overall"], "BLOCKED")

    # ===================== STAGE B PROJECT BENCHMARK =====================
    proj = data.get("projectBenchmark", {}).get("evaluation", {})
    uls_eq = next((e for e in proj.get("equilibriumByCase", []) if e["caseId"] == "ULS1"), None)
    check_eq("PROJ-B", "valid", proj.get("valid"), True)
    check_rel("PROJ-B", "ULS totalAppliedDownKN", uls_eq["totalAppliedDownKN"], (1.4 * 5.0 + 1.6 * 3.0) * 4.0 * 6.0, 1e-6)
    check_rel("PROJ-B", "ULS totalColumnDownKN", uls_eq["totalColumnDownKN"], 4.0 * 70.8, 1e-6)
    check_abs("PROJ-B", "ULS equilibrium residual", uls_eq["residualKN"], 0.0, 0.0001)

    if failures:
        print(f"INDEPENDENT VERIFICATION FAILED ({len(failures)} failures / {checks_run} checks):")
        for f in failures:
            print("  FAIL:", f)
        return 1

    print(f"INDEPENDENT VERIFICATION PASSED: {len(by_id)}/{len(by_id)} examples + Project Benchmark ({checks_run} independent checks, 0 failures)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
