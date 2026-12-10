#!/usr/bin/env python3
"""
Independent first-principles pre-sealing script for Phase 1 (D2-SLAB-01):
Two-Way Solid Slab Per-Edge Linear Shear Verification.
Authoritative basis: HK BD CoP for Structural Use of Concrete 2013 (2020 Ed.)
- Table 6.3 Notes 1-3 (printed p.49 / PDF p.63)
- Table 6.7 (printed p.59 / PDF p.73)
- Cl. 6.1.3.5 & Table 6.8 (printed p.60 / PDF p.74)
- Cl. 6.1.2.5(c) (printed p.49 / PDF p.63)
- Cl. 9.3.2 (printed p.140 / PDF p.154)
"""
import hashlib
import json
import math
from pathlib import Path

RATIO_GRID = [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2.0]

TABLE_6_7 = {
    "case1_interior": {
        "betaVxCont": [0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.50],
        "betaVxDisc": None,
        "betaVyCont": 0.33,
        "betaVyDisc": 0.0,
    },
    "case4_two_adj_disc": {
        "betaVxCont": [0.40, 0.44, 0.47, 0.50, 0.52, 0.54, 0.57, 0.60],
        "betaVxDisc": [0.26, 0.29, 0.31, 0.33, 0.34, 0.35, 0.38, 0.40],
        "betaVyCont": 0.40,
        "betaVyDisc": 0.26,
    },
    "case5_two_short_disc": {
        "betaVxCont": [0.40, 0.43, 0.45, 0.47, 0.48, 0.49, 0.52, 0.54],
        "betaVxDisc": None,
        "betaVyCont": 0.0,
        "betaVyDisc": 0.26,
    },
    "case6_two_long_disc": {
        "betaVxCont": None,
        "betaVxDisc": [0.26, 0.29, 0.31, 0.33, 0.34, 0.35, 0.38, 0.40],
        "betaVyCont": 0.40,
        "betaVyDisc": 0.0,
    },
    "case9_four_disc_restrained": {
        "betaVxCont": None,
        "betaVxDisc": [0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.50],
        "betaVyCont": 0.0,
        "betaVyDisc": 0.33,
    },
}

def interp(r, vals):
    r_c = max(RATIO_GRID[0], min(RATIO_GRID[-1], r))
    for i in range(len(RATIO_GRID) - 1):
        r0, r1 = RATIO_GRID[i], RATIO_GRID[i + 1]
        if r0 <= r_c <= r1:
            t = (r_c - r0) / (r1 - r0)
            return vals[i] + t * (vals[i + 1] - vals[i])
    return vals[-1]

def bar_area(d):
    return math.pi * d * d / 4.0

def as_per_m(dia, spacing):
    return bar_area(dia) * 1000.0 / spacing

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

def classify(v, vc_no, vc_links, vr, vmax, h, anch):
    boundary = (v == vc_no) or (v == vc_links + vr)
    if v > vmax:
        regime = "CRUSHING"
    elif v < vc_no:
        regime = "NO_LINKS"
    elif v < vc_links + vr:
        regime = "MINIMUM_LINKS_REQUIRED"
    else:
        regime = "DESIGNED_LINKS_REQUIRED"
    if v > vmax or (v >= vc_no and h < 200):
        status = "FAIL"
    elif v >= vc_no or not anch:
        status = "WARN"
    else:
        status = "PASS"
    return {"regime": regime, "status": status, "boundaryReview": boundary}

def eval_two_way(inp):
    lx = inp["lxM"]
    ly = inp["lyM"]
    short_span = min(lx, ly)
    long_span = max(lx, ly)
    ratio = long_span / short_span
    sw = (inp["thicknessMm"] / 1000.0) * 24.5 if inp["includeSelfWeight"] else 0.0
    n_uls = 1.4 * (sw + inp["gkFinishesKPa"]) + 1.6 * inp["qkImposedKPa"]

    dx = inp["thicknessMm"] - inp["coverMm"] - inp["barDiaX"] / 2.0
    dy = inp["thicknessMm"] - inp["coverMm"] - inp["barDiaX"] - inp["barDiaY"] / 2.0
    top_x = inp["topBarDia"]
    top_s_x = inp["topBarSpacingMm"]
    top_y = inp.get("topBarDiaY", top_x)
    top_s_y = inp.get("topBarSpacingYmm", top_s_x)
    d_top_x = inp["thicknessMm"] - inp["coverMm"] - top_x / 2.0
    d_top_y = inp["thicknessMm"] - inp["coverMm"] - top_x - top_y / 2.0

    case_id = inp["twoWayCase"]
    if case_id == "table65_simply_supported":
        t = TABLE_6_7["case9_four_disc_restrained"]
        b_vx_c = 0.0
        b_vx_d = interp(ratio, t["betaVxDisc"])
        b_vy_c = 0.0
        b_vy_d = t["betaVyDisc"]
    else:
        t = TABLE_6_7[case_id]
        b_vx_c = interp(ratio, t["betaVxCont"]) if t["betaVxCont"] else 0.0
        b_vx_d = interp(ratio, t["betaVxDisc"]) if t["betaVxDisc"] else 0.0
        b_vy_c = t["betaVyCont"]
        b_vy_d = t["betaVyDisc"]

    vmax = min(0.8 * math.sqrt(inp["fcu"]), 7.0)
    vr = vr_hk(inp["fcu"])
    anch = inp.get("slabShearAnchorageConfirmed") is True

    edge_specs = [
        ("tw_x_cont", "X", "top", "tw_x_neg", b_vx_c, d_top_x, as_per_m(top_x, top_s_x)),
        ("tw_x_disc", "X", "bottom", "tw_x_pos", b_vx_d, dx, as_per_m(inp["barDiaX"], inp["barSpacingXmm"])),
        ("tw_y_cont", "Y", "top", "tw_y_neg", b_vy_c, d_top_y, as_per_m(top_y, top_s_y)),
        ("tw_y_disc", "Y", "bottom", "tw_y_pos", b_vy_d, dy, as_per_m(inp["barDiaY"], inp["barSpacingYmm"])),
    ]

    edges = []
    for edge_id, direction, face, strip_id, beta, d_eff, as_prov in edge_specs:
        if beta <= 0.0:
            continue
        V = beta * n_uls * short_span
        v = (V * 1000.0) / (1000.0 * d_eff)
        no_l = table63(inp["fcu"], as_prov, 1000.0, d_eff, False)
        wi_l = table63(inp["fcu"], as_prov, 1000.0, d_eff, True)
        cl = classify(v, no_l["vcMPa"], wi_l["vcMPa"], vr, vmax, inp["thicknessMm"], anch)
        edges.append({
            "edgeId": edge_id,
            "direction": direction,
            "tensionFace": face,
            "stripId": strip_id,
            "betaV": beta,
            "shearKNPerM": V,
            "dMm": d_eff,
            "AsEffectiveMm2PerM": as_prov,
            "vMPa": v,
            "vcMPa": no_l["vcMPa"],
            "vcWithMinimumLinksMPa": wi_l["vcMPa"],
            "utilRatio": v / no_l["vcMPa"],
            "regime": cl["regime"],
            "status": cl["status"],
            "boundaryReview": cl["boundaryReview"],
        })

    rank = {"FAIL": 3, "WARN": 2, "PASS": 1}
    gov = max(edges, key=lambda e: (rank[e["status"]], e["utilRatio"], e["vMPa"]))
    return {
        "nUlsKPa": n_uls,
        "dxMm": dx,
        "dyMm": dy,
        "dTopXMm": d_top_x,
        "dTopYMm": d_top_y,
        "vmaxMPa": vmax,
        "vrMPa": vr,
        "edges": edges,
        "governingEdgeId": gov["edgeId"],
        "governingDirection": gov["direction"],
        "governingTensionFace": gov["tensionFace"],
        "governingV_kNPerM": gov["shearKNPerM"],
        "governing_vMPa": gov["vMPa"],
        "governing_vcMPa": gov["vcMPa"],
        "governingStatus": gov["status"],
        "governingRegime": gov["regime"],
        "governingBoundaryReview": gov["boundaryReview"],
    }

BASE = {
    "slabType": "two-way",
    "lxM": 6.0,
    "lyM": 6.0,
    "thicknessMm": 600,
    "coverMm": 30,
    "oneWaySupport": "continuous",
    "oneWaySpanCount": 3,
    "twoWayCase": "case6_two_long_disc",
    "columnLocation": "internal",
    "colWidthXmm": 500,
    "colWidthYmm": 500,
    "hasDropPanel": False,
    "dropSizeXmm": 2000,
    "dropSizeYmm": 2000,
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
    "toppingMm": 80,
    "ribWidthMm": 150,
    "ribSpacingMm": 900,
    "solidHeadSizeMm": 1800,
    "fcu": 40,
    "mainSteelGrade": "500B",
    "linkSteelGrade": "500B",
    "barDiaX": 25,
    "barSpacingXmm": 100,
    "barDiaY": 12,
    "barSpacingYmm": 300,
    "topBarDia": 20,
    "topBarSpacingMm": 150,
    "waffleBarsPerRib": 2,
    "punchLinkDia": 10,
    "includeSelfWeight": True,
    "gkFinishesKPa": 12.0,
    "qkImposedKPa": 2.0,
    "crackLimitMm": 0.3,
    "slabShearAnchorageConfirmed": True,
}

# Construct exact equality case P1-TW-05:
# case1_interior, lx=5, ly=5, h=250, c=25, topBarDia=16, topBarSpacingMm=150, topBarDiaY=16, topBarSpacingYmm=150, fcu=40
# Governing edge is tw_y_cont because betaVyCont=betaVxCont=0.33 and dTopY (250-25-16-8=201) < dTopX (250-25-8=217)!
p5_base = {
    **BASE,
    "lxM": 5.0,
    "lyM": 5.0,
    "thicknessMm": 250,
    "coverMm": 25,
    "twoWayCase": "case1_interior",
    "barDiaX": 12,
    "barSpacingXmm": 150,
    "barDiaY": 12,
    "barSpacingYmm": 150,
    "topBarDia": 16,
    "topBarSpacingMm": 150,
    "topBarDiaY": 16,
    "topBarSpacingYmm": 150,
    "includeSelfWeight": False,
    "qkImposedKPa": 0.0,
    "slabShearAnchorageConfirmed": True,
}
d_top_y_p5 = 250 - 25 - 16 - 8  # 201 mm
as_top_y_p5 = as_per_m(16, 150)
vc_p5 = table63(40, as_top_y_p5, 1000.0, d_top_y_p5, False)["vcMPa"]
# v = (0.33 * (1.4 * gk) * 5.0 * 1000) / (1000 * d_top_y_p5) = vc_p5
# => gk = vc_p5 * d_top_y_p5 / (0.33 * 1.4 * 5.0)
gk_eq_p5 = (vc_p5 * d_top_y_p5) / (0.33 * 1.4 * 5.0)

# Verify exact IEEE 754 equality v == vc in Python (and check near-below / near-above)
p5_eq = {**p5_base, "gkFinishesKPa": gk_eq_p5}
p5_below = {**p5_base, "gkFinishesKPa": gk_eq_p5 * 0.9999}
p5_above_thin = {**p5_base, "thicknessMm": 199, "gkFinishesKPa": gk_eq_p5 * 1.0001}

cases_raw = [
    ("P1-TW-01-Y-cont-weak-topY", {**BASE, "topBarDiaY": 12, "topBarSpacingYmm": 300}),
    ("P1-TW-02a-X-cont-vs-Y-disc", {**BASE, "twoWayCase": "case5_two_short_disc"}),
    ("P1-TW-02b-Y-disc-governs-by-ratio", {
        **BASE,
        "twoWayCase": "case5_two_short_disc",
        "topBarDia": 25,
        "topBarSpacingMm": 100,
        "barDiaY": 10,
        "barSpacingYmm": 400,
        "gkFinishesKPa": 30.0,
    }),
    ("P1-TW-03-four-edges-active-1.25", {
        **BASE,
        "twoWayCase": "case4_two_adj_disc",
        "lxM": 4.8,
        "lyM": 6.0,
        "thicknessMm": 220,
        "coverMm": 25,
        "barDiaX": 12,
        "barSpacingXmm": 150,
        "barDiaY": 10,
        "barSpacingYmm": 200,
        "topBarDia": 16,
        "topBarSpacingMm": 150,
        "topBarDiaY": 12,
        "topBarSpacingYmm": 175,
        "gkFinishesKPa": 2.5,
        "qkImposedKPa": 4.0,
    }),
    ("P1-TW-04-table65-thin-FAIL", {
        **BASE,
        "twoWayCase": "table65_simply_supported",
        "lxM": 4.0,
        "lyM": 6.0,
        "thicknessMm": 180,
        "coverMm": 25,
        "barDiaX": 12,
        "barSpacingXmm": 200,
        "barDiaY": 10,
        "barSpacingYmm": 300,
        "includeSelfWeight": True,
        "gkFinishesKPa": 24.0,
        "qkImposedKPa": 15.0,
    }),
    ("P1-TW-05a-exact-equality-WARN", p5_eq),
    ("P1-TW-05b-below-equality-PASS", p5_below),
    ("P1-TW-05c-above-equality-thin-199-FAIL", p5_above_thin),
    ("P1-TW-06-unconfirmed-anchorage-WARN", {**p5_below, "slabShearAnchorageConfirmed": False}),
    ("P1-TW-08-crushing-vmax-FAIL", {
        **BASE,
        "twoWayCase": "case1_interior",
        "lxM": 6.0,
        "lyM": 6.0,
        "thicknessMm": 220,
        "coverMm": 25,
        "fcu": 35,
        "topBarDia": 16,
        "topBarSpacingMm": 150,
        "topBarDiaY": 16,
        "topBarSpacingYmm": 150,
        "gkFinishesKPa": 200.0,
        "qkImposedKPa": 150.0,
    }),
    ("P1-TW-07-C100-deep-800-capped80", {
        **BASE,
        "twoWayCase": "case1_interior",
        "lxM": 8.0,
        "lyM": 8.0,
        "thicknessMm": 850,
        "coverMm": 35,
        "fcu": 100,
        "topBarDia": 20,
        "topBarSpacingMm": 200,
        "topBarDiaY": 20,
        "topBarSpacingYmm": 200,
        "gkFinishesKPa": 10.0,
        "qkImposedKPa": 5.0,
    }),
]

sealed = {
    "phase": "P1-two-way-solid-slab-linear-shear",
    "authority": "HK BD CoP for Structural Use of Concrete 2013 (2020 Ed.): Table 6.3 (p.49/PDF 63), Table 6.7 (p.59/PDF 73), Cl. 6.1.3.5 & Table 6.8 (p.60/PDF 74), Cl. 6.1.2.5(c) (p.49/PDF 63), Cl. 9.3.2 (p.140/PDF 154)",
    "cases": [],
}

for cid, inp in cases_raw:
    sealed["cases"].append({
        "id": cid,
        "inputs": inp,
        "expected": eval_two_way(inp),
    })

out_path = Path("/home/ubuntu/hksv-slab-remediation/docs/audits/slab-p1-two-way/p1-two-way-fixtures.json")
content = json.dumps(sealed, indent=2) + "\n"
out_path.write_text(content, encoding="utf-8")
sha = hashlib.sha256(content.encode("utf-8")).hexdigest()
(out_path.parent / "p1-two-way-fixtures.sha256").write_text(f"{sha}  p1-two-way-fixtures.json\n", encoding="utf-8")

print("Sealed P1 fixtures SHA-256:", sha)
for c in sealed["cases"]:
    e = c["expected"]
    print(f"  {c['id']}: gov={e['governingEdgeId']} ({e['governingDirection']}/{e['governingTensionFace']}), "
          f"v={e['governing_vMPa']:.6f}, vc={e['governing_vcMPa']:.6f}, "
          f"regime={e['governingRegime']}, status={e['governingStatus']}, eq={e['governingBoundaryReview']}")
