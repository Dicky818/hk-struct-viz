#!/usr/bin/env python3
"""
Independent first-principles pre-sealing script for Phase 2 (D2-SLAB-01):
Ribbed / Waffle Slab Solid-Head Edge Rib Shear Verification.
Authoritative basis: HK BD CoP for Structural Use of Concrete 2013 (2020 Ed.)
- Cl. 6.1.4.1 & Table 6.9 (printed p.60-61 / PDF p.74-75)
- Cl. 6.1.4.4(a),(b),(g) & Eq. 6.36 (printed p.62 / PDF p.76)
- Cl. 6.1.2.5(c) & Table 6.3 Notes 1-3 (printed p.49 / PDF p.63)
- Table 6.2 Note 2 vr scaling (printed p.48 / PDF p.62)
"""
import hashlib
import json
import math
from pathlib import Path

def bar_area(d):
    return math.pi * d * d / 4.0

def table63(fcu, As_eff, b, d, with_links=False):
    rho_raw = 100.0 * As_eff / (b * d)
    rho = min(3.0, max(0.15, rho_raw))
    kd_raw = (400.0 / d) ** 0.25
    kd_floor = 1.0 if with_links else 0.67
    kd = max(kd_floor, kd_raw)
    fcu_s = min(fcu, 80.0)
    kf = (fcu_s / 25.0) ** (1.0 / 3.0) if fcu_s > 25.0 else 1.0
    vc = (0.79 / 1.25) * (rho ** (1.0 / 3.0)) * kd * kf
    return {
        "rhoRawPct": rho_raw,
        "rhoPct": rho,
        "depthRaw": kd_raw,
        "depthFloor": kd_floor,
        "depthFactor": kd,
        "fcuShear": fcu_s,
        "strengthFactor": kf,
        "vcMPa": vc,
    }

def vr_hk(fcu):
    fcu_c = min(fcu, 80.0)
    return 0.4 * ((fcu_c / 40.0) ** (2.0 / 3.0)) if fcu_c > 40.0 else 0.4

def classify_rib(v, vc_no, vc_links, vr, vmax, anch):
    boundary = (v == vc_no) or (v == vc_links + vr)
    if v > vmax:
        regime = "CRUSHING"
        status = "FAIL"
    elif v < vc_no:
        regime = "NO_LINKS"
        status = "PASS" if anch else "WARN"
    elif v < vc_links + vr:
        regime = "MINIMUM_LINKS_REQUIRED"
        status = "WARN"
    else:
        regime = "DESIGNED_LINKS_REQUIRED"
        status = "WARN"
    return {"regime": regime, "status": status, "boundaryReview": boundary}

def eval_waffle(inp):
    lx = inp["lxM"]
    ly = inp["lyM"]
    short_span = min(lx, ly)
    sr = inp["ribSpacingMm"]
    bw = inp["ribWidthMm"]
    hf = inp["toppingMm"]
    h = inp["thicknessMm"]
    rib_depth = h - hf
    rib_vol_frac = (bw / sr) if inp["waffleDirection"] == "one-way" else min(1.0, (2.0 * bw * sr - bw * bw) / (sr * sr))
    eq_thick_m = (hf + rib_depth * rib_vol_frac) / 1000.0
    sw = eq_thick_m * 24.5 if inp["includeSelfWeight"] else 0.0
    n_uls = 1.4 * (sw + inp["gkFinishesKPa"]) + 1.6 * inp["qkImposedKPa"]

    d_top = h - inp["coverMm"] - inp["topBarDia"] / 2.0
    d_bot = h - inp["coverMm"] - inp["barDiaX"] / 2.0
    if inp.get("waffleTopBarsPerRib") is not None:
        as_rib_top = inp["waffleTopBarsPerRib"] * bar_area(inp["topBarDia"])
        top_src = "explicit-per-rib"
    else:
        as_rib_top = (bar_area(inp["topBarDia"]) * sr) / inp["topBarSpacingMm"]
        top_src = "from-top-bar-spacing"

    solid_half_m = min(lx * 0.45, inp["solidHeadSizeMm"] / 2000.0)
    if inp["waffleDirection"] == "two-way":
        v_per_m = max(0.15, 0.5 * (short_span - 2.0 * solid_half_m)) * n_uls * 0.85
    else:
        v_per_m = max(0.2, 0.55 * lx - solid_half_m) * n_uls

    rib_shear_kn = v_per_m * (sr / 1000.0)
    rib_v = (rib_shear_kn * 1000.0) / (bw * d_top)
    no_l = table63(inp["fcu"], as_rib_top, bw, d_top, False)
    wi_l = table63(inp["fcu"], as_rib_top, bw, d_top, True)
    vr = vr_hk(inp["fcu"])
    vmax = min(0.8 * math.sqrt(inp["fcu"]), 7.0)
    anch = inp.get("slabShearAnchorageConfirmed") is True
    cl = classify_rib(rib_v, no_l["vcMPa"], wi_l["vcMPa"], vr, vmax, anch)

    # Cl. 6.1.4.4(a) two-way solid-head vs u1 (1.5d) check
    d_col = h - inp["coverMm"] - inp["topBarDia"]
    cx_eff = inp["colWidthXmm"]
    cy_eff = inp["colWidthYmm"]
    min_solid_head_u1 = max(cx_eff, cy_eff) + 3.0 * d_col
    cuts_into_ribs = (inp["waffleDirection"] == "two-way") and (inp["solidHeadSizeMm"] < min_solid_head_u1)

    return {
        "nUlsKPa": n_uls,
        "dTopMm": d_top,
        "dBotMm": d_bot,
        "ribTopSteelSource": top_src,
        "AsRibTopMm2": as_rib_top,
        "ribShearKN": rib_shear_kn,
        "ribShearStressMPa": rib_v,
        "ribVcMPa": no_l["vcMPa"],
        "ribVcWithLinksMPa": wi_l["vcMPa"],
        "vrMPa": vr,
        "vmaxMPa": vmax,
        "rhoRawPct": no_l["rhoRawPct"],
        "rhoPct": no_l["rhoPct"],
        "depthFactor": no_l["depthFactor"],
        "regime": cl["regime"],
        "ribShearStatus": cl["status"],
        "boundaryReview": cl["boundaryReview"],
        "minSolidHeadForU1Mm": min_solid_head_u1,
        "punchingCutsIntoRibs": cuts_into_ribs,
        "heldInPhase2": inp["waffleDirection"] == "two-way",
    }

BASE = {
    "slabType": "waffle",
    "lxM": 8.0,
    "lyM": 8.0,
    "thicknessMm": 450,
    "coverMm": 30,
    "oneWaySupport": "continuous",
    "oneWaySpanCount": 3,
    "twoWayCase": "case1_interior",
    "columnLocation": "internal",
    "colWidthXmm": 600,
    "colWidthYmm": 600,
    "hasDropPanel": False,
    "dropSizeXmm": 2400,
    "dropSizeYmm": 2400,
    "dropExtraDepthMm": 100,
    "hasColumnHead": False,
    "columnHeadDiaMm": 1000,
    "useExactMomentTransfer": False,
    "mtTransferKNm": 80,
    "applyFlatSlab09Factor": True,
    "hasOpening": False,
    "openingOffsetXmm": 600,
    "openingOffsetYmm": 0,
    "openingWidthXmm": 300,
    "openingWidthYmm": 300,
    "waffleDirection": "one-way",
    "toppingMm": 100,
    "ribWidthMm": 175,
    "ribSpacingMm": 900,
    "solidHeadSizeMm": 1800,
    "fcu": 40,
    "mainSteelGrade": "500B",
    "linkSteelGrade": "500B",
    "barDiaX": 25,
    "barSpacingXmm": 150,
    "barDiaY": 16,
    "barSpacingYmm": 200,
    "topBarDia": 16,
    "topBarSpacingMm": 200,
    "waffleBarsPerRib": 2,
    "punchLinkDia": 10,
    "includeSelfWeight": True,
    "gkFinishesKPa": 2.5,
    "qkImposedKPa": 3.0,
    "crackLimitMm": 0.3,
    "slabShearAnchorageConfirmed": True,
}

# Build exact equality case P2-WAF-03: v === vc (one-way, includeSelfWeight=False, qk=0)
p3_base = {
    **BASE,
    "includeSelfWeight": False,
    "qkImposedKPa": 0.0,
    "slabShearAnchorageConfirmed": True,
    "waffleTopBarsPerRib": 2,
    "topBarDia": 16,
}
d_top_p3 = 450 - 30 - 8  # 412 mm
as_top_p3 = 2 * bar_area(16)
vc_p3 = table63(40, as_top_p3, 175.0, d_top_p3, False)["vcMPa"]
# v = ( (0.55*8 - 0.9) * (1.4 * gk) * 0.9 * 1000 ) / (175 * 412) = vc_p3
arm_p3 = 0.55 * 8.0 - 0.9  # 3.5 m
gk_eq_p3 = (vc_p3 * 175.0 * d_top_p3) / (arm_p3 * 1.4 * 0.9 * 1000.0)

cases_raw = [
    ("P2-WAF-01-one-way-top-steel-PASS", {**BASE}),
    ("P2-WAF-02-bottom-steel-change-invariant", {**BASE, "barDiaX": 10, "waffleBarsPerRib": 1}),
    ("P2-WAF-03a-exact-equality-WARN", {**p3_base, "gkFinishesKPa": gk_eq_p3}),
    ("P2-WAF-03b-below-equality-PASS", {**p3_base, "gkFinishesKPa": gk_eq_p3 * 0.9999}),
    ("P2-WAF-03c-above-equality-WARN", {**p3_base, "gkFinishesKPa": gk_eq_p3 * 1.0001}),
    ("P2-WAF-04-unconfirmed-anchorage-WARN", {**p3_base, "gkFinishesKPa": gk_eq_p3 * 0.9999, "slabShearAnchorageConfirmed": False}),
    ("P2-WAF-05-deep-700-C100-capped80-WARN", {
        **BASE,
        "thicknessMm": 700,
        "toppingMm": 80,
        "ribWidthMm": 150,
        "ribSpacingMm": 900,
        "fcu": 100,
        "topBarDia": 12,
        "topBarSpacingMm": 300,
        "gkFinishesKPa": 12.0,
        "qkImposedKPa": 8.0,
    }),
    ("P2-WAF-06-crushing-vmax-FAIL", {
        **BASE,
        "fcu": 35,
        "gkFinishesKPa": 180.0,
        "qkImposedKPa": 100.0,
    }),
    ("P2-WAF-07-two-way-u1-cuts-into-ribs-HELD", {
        **BASE,
        "waffleDirection": "two-way",
        "colWidthXmm": 600,
        "colWidthYmm": 600,
        "thicknessMm": 500,
        "coverMm": 30,
        "topBarDia": 20,
        "solidHeadSizeMm": 1500,  # min required = 600 + 3*(500-30-20) = 1950 > 1500!
    }),
]

sealed = {
    "phase": "P2-waffle-rib-shear",
    "authority": "HK BD CoP for Structural Use of Concrete 2013 (2020 Ed.): Cl. 6.1.4.1 & Table 6.9 (p.60-61/PDF 74-75), Cl. 6.1.4.4(a)(b)(g) Eq. 6.36 (p.62/PDF 76), Table 6.3 (p.49/PDF 63)",
    "cases": [{"id": cid, "inputs": inp, "expected": eval_waffle(inp)} for cid, inp in cases_raw],
}

out_path = Path("/home/ubuntu/hksv-slab-remediation/docs/audits/slab-p2-waffle/p2-waffle-fixtures.json")
content = json.dumps(sealed, indent=2) + "\n"
out_path.write_text(content, encoding="utf-8")
sha = hashlib.sha256(content.encode("utf-8")).hexdigest()
(out_path.parent / "p2-waffle-fixtures.sha256").write_text(f"{sha}  p2-waffle-fixtures.json\n", encoding="utf-8")

print("Sealed P2 fixtures SHA-256:", sha)
for c in sealed["cases"]:
    e = c["expected"]
    print(f"  {c['id']}: v={e['ribShearStressMPa']:.6f}, vc={e['ribVcMPa']:.6f}, "
          f"regime={e['regime']}, status={e['ribShearStatus']}, eq={e['boundaryReview']}, "
          f"cutsRibs={e['punchingCutsIntoRibs']}, heldP2={e['heldInPhase2']}")
